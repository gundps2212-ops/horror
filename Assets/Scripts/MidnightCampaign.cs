using System;
using System.Collections.Generic;
using UnityEngine;
using Random = UnityEngine.Random;

public class MidnightCampaign : MonoBehaviour {
    const int N=13;
    const float Cell=3.4f;
    readonly string[] maps={"Haunted Mansion","Abandoned Hospital","Underground Prison","Haunted Village","Underground Lab","Dark Forest","Cursed Palace"};
    readonly string[] ghosts={"Cursed Woman","Possessed Doll","Masked Keeper","Cursed Bride","Crawler","Shadow","All Six"};
    readonly string[] story={"Find the diary, the broken portrait and the brass key.","Recover patient records, a doll fragment and the ward key.","Find the guard log, the chain and the cell key.","Recover the wedding letter, the anklet and the shrine key.","Find the experiment record, power fuse and security key.","Find the missing traveller's note, lantern and forest key.","Recover the family seal, ritual book and final key."};
    readonly string[,] relics={{"Diary","Broken portrait","Brass key"},{"Patient records","Doll fragment","Ward key"},{"Guard log","Chain","Cell key"},{"Wedding letter","Anklet","Shrine key"},{"Experiment record","Power fuse","Security key"},{"Traveller note","Lantern","Forest key"},{"Family seal","Ritual book","Final key"}};
    readonly Color[] palettes={new Color(.22f,.13f,.09f),new Color(.17f,.25f,.23f),new Color(.19f,.19f,.21f),new Color(.29f,.19f,.12f),new Color(.10f,.20f,.24f),new Color(.12f,.21f,.13f),new Color(.25f,.12f,.14f)};
    class Enemy { public Transform root; public Transform body; public int kind; public float wander, special, repath; public Vector2Int target; public List<Vector2Int> route=new List<Vector2Int>(); }
    class Item { public GameObject obj; public string title; public bool taken; }
    readonly List<Enemy> enemies=new List<Enemy>();
    readonly List<Item> items=new List<Item>();
    readonly List<Vector2Int> open=new List<Vector2Int>();
    readonly List<Material> mats=new List<Material>();
    readonly List<Vector3> hides=new List<Vector3>();
    bool[,] floor;
    Transform world,player,exit;
    CharacterController controller;
    Camera cam;
    Light torch;
    AudioSource sound;
    AudioClip drone, sting;
    float yaw,pitch,energy=100,stamina=100,survive,noise,scare,noticeTime;
    float verticalSpeed, difficulty=1;
    int level,found,leftFinger=-1,rightFinger=-1;
    Vector2 touchStart,touchMove;
    bool started,dead,won,paused,hidden,crouch,torchOn=true;
    string notice="";
    bool mobile;
    GUIStyle titleStyle, labelStyle;
    void Awake(){
        Application.targetFrameRate=60;
        mobile=Application.isMobilePlatform;
        drone=Tone("Drone",5,47,false);
        sting=Tone("Sting",.65f,96,true);
        sound=gameObject.AddComponent<AudioSource>();
        sound.clip=drone; sound.loop=true; sound.volume=.19f; sound.Play();
        Cursor.lockState=CursorLockMode.None;
    }
    AudioClip Tone(string id,float seconds,float hz,bool harsh){
        int rate=22050,n=(int)(rate*seconds); float[] data=new float[n];
        for(int i=0;i<n;i++){float t=(float)i/rate;float envelope=harsh?Mathf.Exp(-t*5):.55f+.25f*Mathf.Sin(2*Mathf.PI*t/seconds);data[i]=envelope*(.35f*Mathf.Sin(2*Mathf.PI*hz*t)+.14f*Mathf.Sin(2*Mathf.PI*hz*1.51f*t)+(harsh ? .12f*Random.Range(-1f,1f):0));}
        var clip=AudioClip.Create(id,n,1,rate,false);clip.SetData(data,0);return clip;
    }
    Material Mat(Color c){var shader=Shader.Find("Standard");if(shader==null)shader=Shader.Find("Universal Render Pipeline/Lit");if(shader==null)shader=Shader.Find("Unlit/Color");var m=new Material(shader);m.color=c;if(m.HasProperty("_Glossiness"))m.SetFloat("_Glossiness",.13f);mats.Add(m);return m;}
    GameObject Shape(PrimitiveType type,string id,Vector3 pos,Vector3 scale,Material m,Transform parent,bool solid=false){
        var o=GameObject.CreatePrimitive(type);o.name=id;o.transform.SetParent(parent,false);o.transform.localPosition=pos;o.transform.localScale=scale;o.GetComponent<Renderer>().sharedMaterial=m;
        var col=o.GetComponent<Collider>();if(!solid&&col){col.enabled=false;Destroy(col);}return o;
    }
    Vector3 P(Vector2Int p,float y=0){return new Vector3(p.x*Cell,y,p.y*Cell);}
    Vector2Int Grid(Vector3 p){return new Vector2Int(Mathf.Clamp(Mathf.RoundToInt(p.x/Cell),0,N-1),Mathf.Clamp(Mathf.RoundToInt(p.z/Cell),0,N-1));}
    bool Valid(Vector2Int p){return p.x>=0&&p.y>=0&&p.x<N&&p.y<N&&floor[p.x,p.y];}
    static readonly Vector2Int[] dirs={Vector2Int.up,Vector2Int.down,Vector2Int.left,Vector2Int.right};
    void Maze(Vector2Int p,System.Random rng){
        floor[p.x,p.y]=true;var d=new List<Vector2Int>(dirs);
        while(d.Count>0){int i=rng.Next(d.Count);var dir=d[i];d.RemoveAt(i);var q=p+dir*2;
            if(q.x<=0||q.y<=0||q.x>=N-1||q.y>=N-1||floor[q.x,q.y])continue;
            var mid=p+dir;floor[mid.x,mid.y]=true;Maze(q,rng);}
    }
    void StartLevel(int index){
        if(world){world.gameObject.SetActive(false);Destroy(world.gameObject);}
        foreach(var m in mats)Destroy(m);mats.Clear();
        enemies.Clear();items.Clear();open.Clear();hides.Clear();
        level=index;found=0;survive=0;energy=100;stamina=100;noise=0;scare=0;hidden=false;crouch=false;torchOn=true;dead=false;won=false;paused=false;started=true;verticalSpeed=0;leftFinger=rightFinger=-1;touchMove=Vector2.zero;
        Random.InitState(447+level*97);
        floor=new bool[N,N];Maze(new Vector2Int(1,1),new System.Random(790+level*31));
        // Open a few extra connections to provide escape loops.
        for(int k=0;k<13;k++){int x=Random.Range(2,N-2),z=Random.Range(2,N-2);if((floor[x-1,z]&&floor[x+1,z])||(floor[x,z-1]&&floor[x,z+1]))floor[x,z]=true;}
        world=new GameObject(maps[level]).transform;
        var wall=Mat(palettes[level]);var ground=Mat(palettes[level]*.54f);var trim=Mat(palettes[level]*1.4f);var black=Mat(new Color(.025f,.025f,.03f));var gold=Mat(new Color(.78f,.51f,.16f));var red=Mat(new Color(.43f,.045f,.045f));
        RenderSettings.ambientLight=new Color(.085f,.09f,.105f);RenderSettings.fog=true;RenderSettings.fogMode=FogMode.ExponentialSquared;RenderSettings.fogColor=new Color(.025f,.032f,.041f);RenderSettings.fogDensity=.035f;
        for(int x=0;x<N;x++)for(int z=0;z<N;z++){
            var p=new Vector2Int(x,z);
            if(!floor[x,z]){Shape(PrimitiveType.Cube,"Wall",P(p,1.7f),new Vector3(Cell,3.4f,Cell),wall,world,true);continue;}
            open.Add(p);Shape(PrimitiveType.Cube,"Floor",P(p,-.12f),new Vector3(Cell,.24f,Cell),ground,world,true);
            if(level!=5&&level!=3)Shape(PrimitiveType.Cube,"Ceiling",P(p,3.35f),new Vector3(Cell,.2f,Cell),black,world,true);
            if((x+z)%3==0){Shape(PrimitiveType.Cube,"Floor seam",P(p,.015f),new Vector3(.035f,.025f,Cell),trim,world);}
            if((x*7+z)%13==0 && p!=new Vector2Int(1,1)){
                var lamp=new GameObject("Weak lamp");lamp.transform.SetParent(world);lamp.transform.position=P(p,2.65f);var light=lamp.AddComponent<Light>();light.type=LightType.Point;light.color=level==4?Color.cyan:new Color(1,.54f,.24f);light.intensity=.6f;light.range=5;light.shadows=LightShadows.None;
                Shape(PrimitiveType.Cube,"Lamp housing",P(p,2.9f),new Vector3(.36f,.18f,.36f),trim,world);
            }
        }
        var start=new Vector2Int(1,1);open.Sort((a,b)=>Distance(a,start).CompareTo(Distance(b,start)));
        var available=new List<Vector2Int>(open);available.Remove(start);
        var end=open[open.Count-1];available.Remove(end);
        for(int i=0;i<3;i++){int j=Random.Range(available.Count/4,available.Count);var p=available[j];available.RemoveAt(j);var obj=Shape(i==2?PrimitiveType.Cylinder:PrimitiveType.Cube,relics[level,i],P(p,.65f),new Vector3(.38f,.35f,.38f),gold,world);items.Add(new Item{obj=obj,title=relics[level,i]});}
        exit=Shape(PrimitiveType.Cube,"Escape portal",P(end,1.25f),new Vector3(.85f,2.5f,.2f),red,world).transform;
        for(int i=0;i<5;i++){int j=Random.Range(available.Count);var p=available[j];available.RemoveAt(j);var pos=P(p);hides.Add(pos);Shape(PrimitiveType.Cube,"Hiding cabinet",pos+new Vector3(.95f,1,0),new Vector3(.65f,2,1),trim,world);}
        for(int i=0;i<Mathf.Min(12,available.Count);i++){var p=available[i];var pos=P(p)+new Vector3(-1.05f,.35f,-.9f);var type=level==5?PrimitiveType.Cylinder:PrimitiveType.Cube;Shape(type,"Debris",pos,new Vector3(.38f,.7f,.38f),trim,world);}
        var pl=new GameObject("Player");player=pl.transform;player.SetParent(world);player.position=P(start,.06f);controller=pl.AddComponent<CharacterController>();controller.height=1.7f;controller.radius=.28f;controller.center=new Vector3(0,.85f,0);controller.stepOffset=.15f;
        var head=new GameObject("First Person Camera");head.transform.SetParent(player,false);head.transform.localPosition=new Vector3(0,1.52f,0);cam=head.AddComponent<Camera>();cam.nearClipPlane=.04f;cam.farClipPlane=70;cam.clearFlags=CameraClearFlags.SolidColor;cam.backgroundColor=RenderSettings.fogColor;head.AddComponent<AudioListener>();
        torch=head.AddComponent<Light>();torch.type=LightType.Spot;torch.range=17;torch.spotAngle=65;torch.intensity=3.1f;torch.color=new Color(.92f,.94f,1);torch.shadows=LightShadows.Hard;
        yaw=0;pitch=0;
        int count=level==6?6:1;
        for(int i=0;i<count;i++){int j=Mathf.Max(0,available.Count-1-i*3);var p=available[j];available.RemoveAt(j);Spawn(level==6?i:level,p,black,red);}
        Message("Chapter "+(level+1)+": "+story[level],9);Lock(true);
    }
    int Distance(Vector2Int a,Vector2Int b){return Mathf.Abs(a.x-b.x)+Mathf.Abs(a.y-b.y);}
    void Spawn(int kind,Vector2Int p,Material dark,Material red){
        var root=new GameObject(ghosts[kind]).transform;root.SetParent(world);root.position=P(p);
        var body=new GameObject("Apparition").transform;body.SetParent(root,false);
        var skin=Mat(kind==5?new Color(.025f,.025f,.04f):new Color(.54f,.56f,.53f));
        var cloth=Mat(kind==0?new Color(.7f,.69f,.64f):kind==3?new Color(.45f,.02f,.04f):kind==1?new Color(.23f,.13f,.10f):new Color(.06f,.065f,.08f));
        Shape(PrimitiveType.Capsule,"Torso",new Vector3(0,1.02f,0),new Vector3(.65f,.87f,.45f),cloth,body);
        Shape(PrimitiveType.Sphere,"Head",new Vector3(0,1.92f,0),new Vector3(.49f,.54f,.47f),kind==2?dark:skin,body);
        for(int side=-1;side<=1;side+=2){Shape(PrimitiveType.Capsule,"Arm",new Vector3(side*.46f,1.04f,.04f),new Vector3(.19f,.67f,.19f),skin,body).transform.localRotation=Quaternion.Euler(0,0,side*15);Shape(PrimitiveType.Sphere,"Eye",new Vector3(side*.10f,1.97f,.22f),Vector3.one*.07f,red,body);}
        if(kind==0||kind==3)Shape(PrimitiveType.Cube,"Hair",new Vector3(0,1.66f,-.23f),new Vector3(.52f,1.01f,.19f),dark,body);
        if(kind==1)body.localScale=Vector3.one*.52f;
        if(kind==4){body.localRotation=Quaternion.Euler(65,0,0);body.localPosition=new Vector3(0,.14f,-.3f);body.localScale=new Vector3(1.2f,.8f,1);}
        if(kind==5)body.localScale=new Vector3(.77f,1.37f,.77f);
        enemies.Add(new Enemy{root=root,body=body,kind=kind,target=p,special=14+kind});
    }
    List<Vector2Int> Path(Vector2Int from,Vector2Int to){
        var result=new List<Vector2Int>();if(!Valid(from)||!Valid(to)||from==to)return result;
        var q=new Queue<Vector2Int>();var prev=new Dictionary<Vector2Int,Vector2Int>();q.Enqueue(from);prev[from]=from;
        while(q.Count>0){var p=q.Dequeue();if(p==to){while(p!=from){result.Add(p);p=prev[p];}result.Reverse();return result;}foreach(var d in dirs){var n=p+d;if(Valid(n)&&!prev.ContainsKey(n)){prev[n]=p;q.Enqueue(n);}}}return result;
    }
    void Message(string s,float duration=4){notice=s;noticeTime=duration;}
    void Lock(bool on){Cursor.lockState=!mobile&&on?CursorLockMode.Locked:CursorLockMode.None;Cursor.visible=mobile||!on;}
    void Update(){
        if(!started||dead||won)return;
        if(Input.GetKeyDown(KeyCode.Escape)){paused=!paused;Lock(!paused);}
        if(paused)return;
        float dt=Time.deltaTime;
        noticeTime-=dt;scare=Mathf.Max(0,scare-dt);
        if(Input.GetKeyDown(KeyCode.F))torchOn=!torchOn;
        if(Input.GetKeyDown(KeyCode.C))crouch=!crouch;
        if(Input.GetKeyDown(KeyCode.E))Interact();
        if(dead||won)return;
        Vector2 move=new Vector2((Input.GetKey(KeyCode.D)?1:0)-(Input.GetKey(KeyCode.A)?1:0),(Input.GetKey(KeyCode.W)?1:0)-(Input.GetKey(KeyCode.S)?1:0));
        if(mobile){foreach(Touch t in Input.touches){
            if(t.phase==TouchPhase.Began&&t.position.y>Screen.height*.22f){if(t.position.x<Screen.width*.45f&&leftFinger<0){leftFinger=t.fingerId;touchStart=t.position;}else if(t.position.x>Screen.width*.45f&&rightFinger<0)rightFinger=t.fingerId;}
            if(t.fingerId==leftFinger){touchMove=Vector2.ClampMagnitude((t.position-touchStart)/85,1);if(t.phase==TouchPhase.Ended||t.phase==TouchPhase.Canceled){leftFinger=-1;touchMove=Vector2.zero;}}
            if(t.fingerId==rightFinger){if(t.phase==TouchPhase.Moved){yaw+=t.deltaPosition.x*.18f;pitch-=t.deltaPosition.y*.18f;}if(t.phase==TouchPhase.Ended||t.phase==TouchPhase.Canceled)rightFinger=-1;}
        }move=touchMove;}else{yaw+=Input.GetAxis("Mouse X")*2.2f;pitch-=Input.GetAxis("Mouse Y")*2.2f;}
        pitch=Mathf.Clamp(pitch,-80,80);player.rotation=Quaternion.Euler(0,yaw,0);cam.transform.localRotation=Quaternion.Euler(pitch,0,0);
        bool sprint=!crouch&&stamina>1&&(Input.GetKey(KeyCode.LeftShift)||(mobile&&move.magnitude>.92f));
        if(hidden&&move.magnitude>.15f)hidden=false;
        float speed=hidden?0:crouch?1.35f:sprint?4.6f:2.75f;
        stamina=Mathf.Clamp(stamina+(sprint&&move.magnitude>.1f?-18:12)*dt,0,100);
        noise=move.magnitude*speed;
        controller.height=crouch?1.15f:1.7f;controller.center=new Vector3(0,controller.height*.5f,0);
        cam.transform.localPosition=Vector3.Lerp(cam.transform.localPosition,new Vector3(0,hidden ? .65f:crouch ? 1.02f:1.52f,0),dt*8);
        verticalSpeed=controller.isGrounded?-2:verticalSpeed-18*dt;
        controller.Move((player.right*move.x+player.forward*move.y).normalized*Mathf.Min(1,move.magnitude)*speed*dt+Vector3.up*verticalSpeed*dt);
        if(torchOn&&!hidden)energy=Mathf.Max(0,energy-dt*.30f);
        torch.enabled=torchOn&&energy>0&&!hidden;torch.intensity=3.1f*(scare>0?Random.Range(.15f,1f):1f);
        float nearest=999;
        foreach(var e in enemies){UpdateEnemy(e,dt);nearest=Mathf.Min(nearest,Vector3.Distance(e.root.position,player.position));if(dead)break;}
        sound.pitch=Mathf.Lerp(.8f,1.25f,Mathf.Clamp01(1-nearest/12));
        if(dead)return;
        if(found==3)survive+=dt;
        if(nearest<8&&Random.value<dt*.035f){scare=.5f;sound.PlayOneShot(sting,.45f);}
        if(Random.value<dt*.015f){scare=.3f;Message("Something is watching you...",2);}
    }
    void UpdateEnemy(Enemy e,float dt){
        var delta=player.position-e.root.position;float dist=delta.magnitude;
        RaycastHit hit; bool blocked=Physics.Linecast(e.root.position+Vector3.up*1.1f,player.position+Vector3.up*.8f,out hit)&&hit.transform!=player; bool sight=!hidden&&dist<13&&!blocked;
        bool hear=!hidden&&noise>2.1f&&dist<(e.kind==2?16:10);
        bool chase=sight||hear||(!hidden&&dist<2.2f);
        e.special-=dt;
        if(e.special<0){e.special=Random.Range(14,24);if(e.kind==3||e.kind==5){var near=open.FindAll(p=>Distance(p,Grid(player.position))>=3&&Distance(p,Grid(player.position))<=5);if(near.Count>0){e.root.position=P(near[Random.Range(0,near.Count)]);e.route.Clear();e.repath=0;scare=.5f;}}}
        if(!hidden&&dist<.93f){dead=true;scare=2;sound.PlayOneShot(sting,1);Lock(false);return;}
        bool watched=e.kind==1&&sight&&Vector3.Dot(cam.transform.forward,(-delta).normalized)>.72f;
        if(watched)return;
        e.repath-=dt;e.wander-=dt;
        if(e.repath<=0){e.repath=.6f;if(chase)e.target=Grid(player.position);else if(e.wander<=0){e.target=open[Random.Range(0,open.Count)];e.wander=6;}e.route=Path(Grid(e.root.position),e.target);}
        Vector3 dest=e.route.Count>0?P(e.route[0]):P(e.target);
        if(chase&&sight&&Grid(e.root.position)==Grid(player.position))dest=player.position;
        dest.y=e.root.position.y;
        float speed=(chase?(e.kind==4?3.25f:e.kind==2?2.8f:2.4f):1.05f)*difficulty;
        var direction=dest-e.root.position;if(direction.sqrMagnitude>.001f){e.root.rotation=Quaternion.Slerp(e.root.rotation,Quaternion.LookRotation(direction),dt*7);e.root.position=Vector3.MoveTowards(e.root.position,dest,speed*dt);}
        if(e.route.Count>0&&Vector3.Distance(e.root.position,P(e.route[0]))<.07f)e.route.RemoveAt(0);
        if(e.kind!=4)e.body.localPosition=Vector3.up*(Mathf.Sin(Time.time*7)*.035f);
    }
    float Need(){return 12+level*4;}
    void Interact(){
        if(!started||paused||dead||won)return;
        if(hidden){hidden=false;Message("You left the hiding place.");return;}
        foreach(var item in items){if(!item.taken&&Vector3.Distance(player.position,item.obj.transform.position)<2){item.taken=true;item.obj.SetActive(false);found++;energy=Mathf.Min(100,energy+15);Message(item.title+" recovered. "+found+"/3",4);return;}}
        if(Vector3.Distance(player.position,exit.position)<2.5f){if(found<3){Message("Find all three relics first.");return;}if(survive<Need()){Message("The curse is resisting. Survive a little longer.");return;}if(level==6){won=true;PlayerPrefs.DeleteKey("midnight_level");PlayerPrefs.Save();Lock(false);return;}PlayerPrefs.SetInt("midnight_level",level+1);PlayerPrefs.Save();StartLevel(level+1);return;}
        foreach(var p in hides)if(Vector3.Distance(p,player.position)<1.7f){hidden=true;Message("Hiding. Move or interact to leave.");return;}
        Message("Nothing within reach.");
    }
    void OnGUI(){
        if(titleStyle==null){titleStyle=new GUIStyle(GUI.skin.label){fontSize=30,fontStyle=FontStyle.Bold,alignment=TextAnchor.MiddleCenter,wordWrap=true};titleStyle.normal.textColor=Color.white;labelStyle=new GUIStyle(GUI.skin.label){fontSize=16,wordWrap=true};labelStyle.normal.textColor=Color.white;}
        var old=GUI.matrix;float s=Mathf.Min(Screen.width/960f,Screen.height/540f);if(s<=0)return;GUI.matrix=Matrix4x4.TRS(new Vector3((Screen.width-960*s)*.5f,(Screen.height-540*s)*.5f,0),Quaternion.identity,new Vector3(s,s,1));
        if(!started||dead||won||paused){
            GUI.Box(new Rect(180,55,600,430),"");
            GUI.Label(new Rect(205,78,550,60),dead?"CAUGHT":won?"THE CURSE IS BROKEN":paused?"PAUSED":"MIDNIGHT: THE CURSE",titleStyle);
            GUI.Label(new Rect(225,150,510,95),dead?"The apparition found you. Retry this chapter.":won?"All seven chapters escaped. The souls are free.":paused?"Return to the nightmare or restart this chapter.":"Seven haunted locations. Six entities. Recover three relics, survive, then escape. Darkness remembers you.",labelStyle);
            if(!started){GUI.Label(new Rect(260,242,440,30),"Difficulty: "+(difficulty==.8f?"Easy":difficulty==1?"Normal":difficulty==1.2f?"Hard":"Nightmare"),labelStyle);if(GUI.Button(new Rect(260,270,440,36),"Change difficulty"))difficulty=difficulty==.8f?1:difficulty==1?1.2f:difficulty==1.2f?1.45f:.8f;if(GUI.Button(new Rect(260,320,440,48),"New campaign")){PlayerPrefs.DeleteKey("midnight_level");PlayerPrefs.Save();StartLevel(0);}if(PlayerPrefs.HasKey("midnight_level")&&GUI.Button(new Rect(260,380,440,48),"Continue saved chapter"))StartLevel(Mathf.Clamp(PlayerPrefs.GetInt("midnight_level"),0,6));}
            else if(paused){if(GUI.Button(new Rect(260,265,440,48),"Resume")){paused=false;Lock(true);}if(GUI.Button(new Rect(260,325,440,48),"Restart chapter"))StartLevel(level);}
            else if(GUI.Button(new Rect(260,295,440,55),won?"Play again":"Retry chapter"))StartLevel(won?0:level);
            GUI.matrix=old;return;
        }
        GUI.Box(new Rect(15,12,450,125),"");GUI.Label(new Rect(28,20,430,106),"CHAPTER "+(level+1)+" / 7  |  "+maps[level]+"\nEntity: "+ghosts[level]+"\nRelics: "+found+"/3   Flashlight: "+(int)energy+"%   Stamina: "+(int)stamina+"%\n"+(found<3?story[level]:survive<Need()?"Survive: "+Mathf.CeilToInt(Need()-survive)+"s":"Find the red exit portal and interact."),labelStyle);
        GUI.Label(new Rect(480,252,25,25),"+",labelStyle);
        if(noticeTime>0)GUI.Box(new Rect(170,405,620,38),notice);
        if(scare>0){GUI.color=new Color(.6f,0,0,.35f);GUI.DrawTexture(new Rect(0,0,960,12),Texture2D.whiteTexture);GUI.DrawTexture(new Rect(0,528,960,12),Texture2D.whiteTexture);GUI.color=Color.white;}
        if(mobile){GUI.Box(new Rect(20,330,125,70),"Drag to move");GUI.Box(new Rect(800,330,140,70),"Drag to look");if(GUI.Button(new Rect(15,470,145,55),"Crouch"))crouch=!crouch;if(GUI.Button(new Rect(180,470,155,55),"Flashlight"))torchOn=!torchOn;if(GUI.Button(new Rect(650,470,155,55),"Interact"))Interact();if(GUI.Button(new Rect(820,470,125,55),"Pause")){paused=true;Lock(false);}}
        else GUI.Label(new Rect(20,500,920,30),"WASD Move | Mouse Look | Shift Sprint | C Crouch | F Flashlight | E Interact / Hide | Esc Pause",labelStyle);
        GUI.matrix=old;
    }
}
