#!/usr/bin/env python3
"""Read public YouTube titles/channels so no film links are guessed."""
import json, urllib.parse, urllib.request, concurrent.futures
new=["Bi7tYNxSs58","KsoHDcJbfH0","yhC1vYswP4g","r5qs2VatnJk","6jg7mO_1CvU","3_GPI1-J49Y","TxPDB5Bl9gA","uZ6Z9smJ7sw","oXEb6XOjd-k","pnlSr70_Ewc"]
old=["Hd1wHBB4j3o","eL9G6Ur12XE","hECL0CJPGio","x0CEwwrOAHo","yiUwDQrOfbs","aD7skcinmvE","pAOWpn07i4Y","hG2J_-_MlUA","k08xi71pjnU","6YJbAK7jFGQ","ViKGiGEhseU","OfCvtkc2xVw","gy9FcIMkF-s","jROch5aVDac","5mHn43xnCMo","H7nwrYkX-kY","9y2hzSbZ9E0","5TC_EsBhy4s"]
def info(id):
  url="https://www.youtube.com/oembed?"+urllib.parse.urlencode({"url":"https://www.youtube.com/watch?v="+id,"format":"json"})
  try:
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req,timeout=12) as res:
      d=json.load(res)
      return {"id":id,"title":d.get("title"),"author_name":d.get("author_name"),"author_url":d.get("author_url")}
  except Exception as e:
    return {"id":id,"error":str(e)[:150]}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
  result=list(pool.map(info, new+old))
print("YOUTUBE_METADATA_BEGIN")
print(json.dumps({"new":result[:len(new)],"old":result[len(new):]},ensure_ascii=False,indent=2))
print("YOUTUBE_METADATA_END")
