# le jingle sur le logo. python3 signer.py video.mp4 jingle.wav sortie.mp4 debut [dossier d'images]
# la musique s'efface a « debut », puis les trois notes, les yeux qui s'ouvrent, « Mok-to ! »
import re,subprocess,sys,os
v,j,s,a=sys.argv[1:5];im=sys.argv[5] if len(sys.argv)>5 else None;a=float(a)
sortie=lambda *c:subprocess.run(c,capture_output=True,text=True)
force=lambda f:float(re.findall(r'I:\s+(-[\d.]+) LUFS',sortie('ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128','-vn','-f','null','-').stderr)[-1])
d=len(os.listdir(im))/30 if im else float(sortie('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',v).stdout)
st='aresample=192000,aformat=channel_layouts=stereo';ms=round(a*1000)
son=f"[0:a]volume={-14-force(v):.1f}dB,afade=t=out:st={a-.22:.3f}:d=0.28,apad,{st}[m];[1:a]volume={-14-force(j):.1f}dB,adelay={ms}|{ms},apad,{st}[j];[m][j]amix=inputs=2:normalize=0,alimiter=limit=0.63:attack=1:level=false,afade=t=out:st={d-.35:.3f}:d=0.35,aresample=44100[s]"
c=['ffmpeg','-y','-v','error','-i',v,'-i',j]+(['-framerate','30','-i',im+'/%04d.jpg'] if im else[])+['-filter_complex',son,'-map','2:v' if im else '0:v','-map','[s]','-t',f'{d:.3f}']
c+=(['-c:v','libx264','-threads','2','-preset','fast','-crf','19','-pix_fmt','yuv420p'] if im else['-c:v','copy'])+['-c:a','aac','-b:a','192k','-movflags','+faststart',s];subprocess.run(c,check=True);print(os.path.basename(s),round(d,2),'s, jingle à',a)
