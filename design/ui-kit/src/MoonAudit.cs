// Run in an isolated, disposable editor project. This file does not ship in Assets.
using UnityEngine;
using UnityEditor;
using UnityEngine.UI;
using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
[Serializable] public class MoonSlot { public int w,h; }
[Serializable] public class MoonEntry {
 public string id,file,category,method,mode;
 public int[] px,unityBorder;
 public float[] pivot;
 public MoonSlot[] sizes;
}
[Serializable] public class MoonList { public MoonEntry[] sprites; }
public class MoonAudit {
 public static void Run(){
  var all=JsonUtility.FromJson<MoonList>(File.ReadAllText("sprites.json")).sprites;
  var report=new List<string>{"id,width,height,borderLBRT,meshTests"};
  int tests=0;
  foreach(var e in all){
   string p="Assets/MoonriseUI/"+e.category+"/"+e.file;
   var ti=(TextureImporter)AssetImporter.GetAtPath(p);
   if(ti==null)throw new Exception("Missing "+p);
   ti.textureType=TextureImporterType.Sprite;
   ti.spriteImportMode=SpriteImportMode.Single;
   ti.spritePixelsPerUnit=100;
   ti.textureCompression=TextureImporterCompression.Uncompressed;
   ti.filterMode=FilterMode.Bilinear;ti.wrapMode=TextureWrapMode.Clamp;
   ti.mipmapEnabled=false;ti.isReadable=false;ti.sRGBTexture=true;
   ti.alphaIsTransparency=e.mode=="RGBA";
   ti.npotScale=TextureImporterNPOTScale.None;
   ti.maxTextureSize=4096;
   var b=e.unityBorder;
   var border=b==null||b.Length!=4?Vector4.zero:new Vector4(b[0],b[1],b[2],b[3]);
   var pivot=new Vector2(e.pivot[0],e.pivot[1]);
   var settings=new TextureImporterSettings();ti.ReadTextureSettings(settings);
   settings.spriteMeshType=SpriteMeshType.FullRect;
   settings.spriteAlignment=(int)SpriteAlignment.Custom;
   settings.spritePivot=pivot;settings.spriteBorder=border;
   ti.SetTextureSettings(settings);ti.SaveAndReimport();
   var s=AssetDatabase.LoadAssetAtPath<Sprite>(p);
   if(!s||s.rect.width!=e.px[0]||s.rect.height!=e.px[1]||s.border!=border||
     (s.pivot-Vector2.Scale(pivot,s.rect.size)).sqrMagnitude>.1f) throw new Exception("Mismatch "+p);
   var go=new GameObject("Test",typeof(RectTransform),typeof(CanvasRenderer),typeof(MoonImage));
   var im=go.GetComponent<MoonImage>();im.sprite=s;
   im.type=border==Vector4.zero?Image.Type.Simple:Image.Type.Sliced;
   int n=0;
   foreach(var z in e.sizes){
     im.rectTransform.sizeDelta=new Vector2(z.w,z.h);
     im.Check(p,border);n++;tests++;
   }
   if(e.id=="panel.dialog.paper"||e.id=="panel.dialog.night"){
     foreach(int h in new int[]{630,990,1400,1760}){im.rectTransform.sizeDelta=new Vector2(936,h);im.Check(p,border);n++;tests++;}
   }
   UnityEngine.Object.DestroyImmediate(go);
   report.Add(e.id+","+e.px[0]+","+e.px[1]+","+string.Join("/",b??new int[0])+","+n);
  }
  File.WriteAllLines("unity-results.csv",report);
  Debug.Log("MOON_OK sprites="+all.Length+" meshChecks="+tests);
 }
}
public sealed class MoonImage:Image {
 public void Check(string path,Vector4 border){
  using(var vh=new VertexHelper()){
   base.OnPopulateMesh(vh);
   if(vh.currentVertCount<4||(border!=Vector4.zero&&vh.currentVertCount<36))throw new Exception("Mesh "+path+" "+vh.currentVertCount);
   var rect=rectTransform.rect;var vs=new List<Vector3>();
   for(int i=0;i<vh.currentVertCount;i++){
    UIVertex v=new UIVertex();vh.PopulateUIVertex(ref v,i);
    vs.Add(v.position);
    if(float.IsNaN(v.position.x)||v.position.x<rect.xMin-.01f||v.position.x>rect.xMax+.01f||v.position.y<rect.yMin-.01f||v.position.y>rect.yMax+.01f)throw new Exception("Out of bounds "+path);
   }
   if(border!=Vector4.zero&&(!vs.Any(v=>Mathf.Abs(v.x-rect.xMin-border.x)<.1f)||!vs.Any(v=>Mathf.Abs(v.y-rect.yMax+border.w)<.1f)))throw new Exception("Slice "+path);
  }
 }
}
