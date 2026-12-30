package ai.nox.portable;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import java.util.ArrayList;
import android.speech.RecognizerIntent;
import org.json.JSONObject;

/** Same-origin viewer. No native JS bridge or automatic permission grants. */
public class MainActivity extends Activity {
 private static final String SITE="https://nox.devs.surf/";
 private static final int PICK=50, DICTATE=51;
 private boolean dictating;
 private WebView view;
 private ValueCallback<Uri[]> pending;
 private boolean multiple;
 private boolean allowed(Uri u){
  return "https".equals(u.getScheme()) && "nox.devs.surf".equals(u.getHost())
    && (u.getPort()==-1||u.getPort()==443) && u.getUserInfo()==null;
 }
 private void finishPicker(Uri[] files){
  ValueCallback<Uri[]> callback=pending;
  pending=null;
  if(callback!=null)callback.onReceiveValue(files);
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  view=new WebView(this);
  setContentView(view);
  WebSettings s=view.getSettings();
  s.setJavaScriptEnabled(true);
  s.setUserAgentString(s.getUserAgentString()+" NoxAndroid51");
  s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);
  s.setAllowContentAccess(false);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  s.setSafeBrowsingEnabled(true);
  view.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
    Uri u=r.getUrl();
    if(allowed(u))return false;
    if("noxvoice:dictate".equals(u.toString()) && r.isForMainFrame() && r.hasGesture()
       && w.getUrl()!=null && allowed(Uri.parse(w.getUrl())) && !dictating){
     new android.app.AlertDialog.Builder(MainActivity.this)
       .setMessage("Use Android dictation? Your speech provider may process audio. Review the draft before sending.")
       .setNegativeButton("Cancel",null)
       .setPositiveButton("Dictate",(dialog,which)->{
        Intent speech=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
          .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
          .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
        try{dictating=true;startActivityForResult(speech,DICTATE);}
        catch(android.content.ActivityNotFoundException e){
         dictating=false;Toast.makeText(MainActivity.this,"Use keyboard dictation",Toast.LENGTH_SHORT).show();
        }
       }).show();
     return true;
    }
    if(r.isForMainFrame()&&"https".equals(u.getScheme())&&r.hasGesture()){
     try{startActivity(new Intent(Intent.ACTION_VIEW,u));}
     catch(Exception e){Toast.makeText(MainActivity.this,"No browser available",Toast.LENGTH_SHORT).show();}
    }
    return true;
   }
   @Override public void onPageStarted(WebView w,String url,android.graphics.Bitmap icon){
    dictating=false;finishPicker(null);
   }
  });
  view.setWebChromeClient(new WebChromeClient(){
   @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
   @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(pending!=null||w.getUrl()==null||!allowed(Uri.parse(w.getUrl()))||
       (params.getMode()!=FileChooserParams.MODE_OPEN&&params.getMode()!=FileChooserParams.MODE_OPEN_MULTIPLE)){
     cb.onReceiveValue(null);return true;
    }
    pending=cb;
    multiple=params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE;
    Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
       .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multiple);
    ArrayList<String> types=new ArrayList<>();
    for(String entry:params.getAcceptTypes())for(String type:entry.split(",")){
     if(type.trim().contains("/"))types.add(type.trim());
     else if(!type.trim().isEmpty()){types.clear();types.add("*/*");}
    }
    if(!types.isEmpty()&&!types.contains("*/*"))i.putExtra(Intent.EXTRA_MIME_TYPES,types.toArray(new String[0]));
    try{startActivityForResult(i,PICK);}
    catch(android.content.ActivityNotFoundException e){
     finishPicker(null);Toast.makeText(MainActivity.this,"No document picker available",Toast.LENGTH_SHORT).show();
    }
    return true;
   }
  });
  view.loadUrl(SITE);
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==DICTATE){
   boolean active=dictating;dictating=false;
   if(active && result==RESULT_OK && data!=null && view.getUrl()!=null && allowed(Uri.parse(view.getUrl()))){
    ArrayList<String> words=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
    if(words!=null && !words.isEmpty() && words.get(0)!=null){
     view.evaluateJavascript("if(location.origin==='https://nox.devs.surf')window.noxDictation51?.("+JSONObject.quote(words.get(0))+")",null);
    }
   }
   return;
  }
  if(request!=PICK||pending==null)return;
  ArrayList<Uri> files=new ArrayList<>();
  if(result==RESULT_OK&&data!=null&&view.getUrl()!=null&&allowed(Uri.parse(view.getUrl()))){
   android.content.ClipData clip=data.getClipData();
   int count=clip==null?1:clip.getItemCount();
   if(count>(multiple?8:1))Toast.makeText(this,"Select fewer files",Toast.LENGTH_SHORT).show();
   else for(int k=0;k<count;k++){
    Uri u=clip==null?data.getData():clip.getItemAt(k).getUri();
    if(u!=null&&"content".equals(u.getScheme())&&u.getAuthority()!=null)files.add(u);
   }
  }
  finishPicker(files.isEmpty()?null:files.toArray(new Uri[0]));
 }
 @Override public void onBackPressed(){if(view.canGoBack())view.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){
  finishPicker(null);
  if(view!=null){view.stopLoading();view.destroy();}
  super.onDestroy();
 }
}
