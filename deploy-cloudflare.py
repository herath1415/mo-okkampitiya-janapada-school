import sys,pathlib,hashlib,json,base64,mimetypes,urllib.request,uuid
sys.path.insert(0,"/opt/muse/skills/custom-connector-setup/bin")
sys.path.insert(0,str(pathlib.Path.home()/"workspace/custom-connectors/custom.cloudflare/bin"))
from cf_api import call
from dynamic_credentials import add_surrogate_to_request, read_json_response
ACC="2e7ce697c1530eda257c4132fb47e55e"; import os
NAME=os.environ.get("WORKER_NAME","mo-okkampitiya-janapada-school")
out=pathlib.Path.home()/"workspace/school-website/out"
files={}
for p in sorted(out.rglob("*")):
 if p.is_file():
  rel="/"+str(p.relative_to(out))
  data=p.read_bytes()
  h=hashlib.sha256(data).hexdigest()[:32]
  files[rel]={"hash":h,"size":len(data),"_data":data}
manifest={k:{"hash":v["hash"],"size":v["size"]} for k,v in files.items()}
print("files",len(manifest))
st,r=call("POST",f"/accounts/{ACC}/workers/scripts/{NAME}/assets-upload-session",{"manifest":manifest})
print("session",st)
res=r.get("result") or {}
jwt=res.get("jwt"); buckets=res.get("buckets") or []
print("buckets",len(buckets),"jwt",bool(jwt))
byhash={v["hash"]:v["_data"] for v in files.values()}
# upload buckets multipart
for bucket in buckets:
 boundary="----"+uuid.uuid4().hex
 body=b""
 for h in bucket:
  data=byhash[h]
  ext=[k for k,v in files.items() if v["hash"]==h][0]
  ct=mimetypes.guess_type(ext)[0] or "application/octet-stream"
  body+=f"--{boundary}\r\nContent-Disposition: form-data; name=\"{h}\"; filename=\"{h}\"\r\nContent-Type: {ct}\r\n\r\n".encode()+base64.b64encode(data)+b"\r\n"
 body+=f"--{boundary}--\r\n".encode()
 req=urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{ACC}/workers/assets/upload?base64=true",data=body,method="POST",headers={"Content-Type":f"multipart/form-data; boundary={boundary}","Authorization":f"Bearer {jwt}"})
 # assets upload uses jwt as bearer, not surrogate
 try:
  with urllib.request.urlopen(req,timeout=60) as resp:
   outj=json.loads(resp.read()); print("bucket upload",resp.status,str(outj)[:300])
   if outj.get("result",{}).get("jwt"): jwt=outj["result"]["jwt"]
 except urllib.error.HTTPError as e:
  print("bucket err",e.code,e.read()[:500]); raise
# PUT script with assets
metadata={"main_module":"worker.js","compatibility_date":"2025-01-01","assets":{"jwt":jwt,"config":{"html_handling":"auto-trailing-slash","not_found_handling":"404-page","run_worker_first":True}}}
boundary="----"+uuid.uuid4().hex
worker=(pathlib.Path.home()/"workspace/school-website/worker.js").read_bytes()
# assets binding name default ASSETS? In metadata assets binding? add bindings
metadata["bindings"]=[{"type":"assets","name":"ASSETS"}]
if NAME!="janapada-school":
 metadata["bindings"].append({"type":"service","name":"FEEDBACK_SVC","service":"janapada-school"})
if NAME=="janapada-school":
 metadata["bindings"].append({"type":"durable_object_namespace","name":"FEEDBACK_DO","class_name":"FeedbackStore"})
 if os.environ.get("DO_MIGRATE"):
  metadata["migrations"]={"old_tag":"","new_tag":"v1","new_sqlite_classes":["FeedbackStore"]}
body=b""
body+=f"--{boundary}\r\nContent-Disposition: form-data; name=\"metadata\"; filename=\"metadata.json\"\r\nContent-Type: application/json\r\n\r\n".encode()+json.dumps(metadata).encode()+b"\r\n"
body+=f"--{boundary}\r\nContent-Disposition: form-data; name=\"worker.js\"; filename=\"worker.js\"\r\nContent-Type: application/javascript+module\r\n\r\n".encode()+worker+b"\r\n"
libcfg=(pathlib.Path.home()/"workspace/school-website/lib/auth-config.js").read_bytes()
body+=f"--{boundary}\r\nContent-Disposition: form-data; name=\"lib/auth-config.js\"; filename=\"lib/auth-config.js\"\r\nContent-Type: application/javascript+module\r\n\r\n".encode()+libcfg+b"\r\n"
body+=f"--{boundary}--\r\n".encode()
req=urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{ACC}/workers/scripts/{NAME}",data=body,method="PUT",headers={"Content-Type":f"multipart/form-data; boundary={boundary}"})
add_surrogate_to_request(req,"custom.cloudflare",allowed_hosts=["api.cloudflare.com"])
try:
 with urllib.request.urlopen(req,timeout=60) as resp:
  print("put",resp.status,resp.read()[:600])
except urllib.error.HTTPError as e:
 print("put err",e.code,e.read()[:1000])
