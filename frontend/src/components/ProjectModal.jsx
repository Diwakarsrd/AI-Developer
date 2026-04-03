import { useState, useEffect } from "react";
import { useStore } from "../store";
import {
  loadProjects, saveProject, deleteProject,
  createProject, exportProjectAsZip, formatRelativeTime,
} from "../lib/projects";

export function ProjectModal({ onClose }) {
  const { files, goal, completionData, setGoal, reset } = useStore();
  const [projects, setProjects]   = useState([]);
  const [newName, setNewName]     = useState("");
  const [creating, setCreating]   = useState(false);

  useEffect(() => {
    setProjects(loadProjects());
  }, []);

  const saveCurrentProject = () => {
    const currentFiles = useStore.getState().files;
    if (!Object.keys(currentFiles).length) return;
    const name = goal.slice(0, 40) || "Untitled";
    const proj = createProject(name, goal);
    proj.files = currentFiles;
    if (completionData?.runCommand) proj.runCommand = completionData.runCommand;
    const saved = saveProject(proj);
    setProjects(loadProjects());
    return saved;
  };

  const loadProject = (proj) => {
    reset();
    setGoal(proj.goal || "");
    // Restore files into store
    Object.entries(proj.files || {}).forEach(([path, content]) => {
      useStore.getState().addFile(path, content);
      useStore.getState().openFile(path);
    });
    onClose();
  };

  const handleCreate = () => {
    if (!newName.trim()) return;
    const proj = createProject(newName.trim());
    saveProject(proj);
    setProjects(loadProjects());
    setNewName("");
    setCreating(false);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    if (!confirm("Delete this project?")) return;
    deleteProject(id);
    setProjects(loadProjects());
  };

  const fileCount = Object.keys(files).length;

  return (
    <div
      style={{
        position:"fixed",inset:0,background:"rgba(0,0,0,.75)",zIndex:1000,
        display:"flex",alignItems:"center",justifyContent:"center",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background:"#111114",border:"1px solid rgba(255,255,255,.12)",
          borderRadius:12,width:560,maxWidth:"95vw",maxHeight:"75vh",
          display:"flex",flexDirection:"column",overflow:"hidden",
          animation:"modalUp .18s cubic-bezier(.34,1.56,.64,1)",
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{padding:"14px 18px",borderBottom:"1px solid rgba(255,255,255,.06)",display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontFamily:"'Geist',sans-serif",fontSize:14,fontWeight:600,color:"#f4f4f8",flex:1}}>Projects</span>
          {fileCount > 0 && (
            <button
              onClick={saveCurrentProject}
              style={{background:"rgba(59,130,246,.15)",border:"1px solid rgba(59,130,246,.35)",borderRadius:6,color:"#60a5fa",cursor:"pointer",fontFamily:"'Geist Mono',monospace",fontSize:11,padding:"4px 10px",letterSpacing:".04em"}}
            >
              Save Current ({fileCount} files)
            </button>
          )}
          <button onClick={onClose} style={{background:"#2a2a32",border:"1px solid rgba(255,255,255,.1)",borderRadius:5,color:"#8888a8",cursor:"pointer",fontSize:12,padding:"3px 8px"}}>✕</button>
        </div>

        <div style={{flex:1,overflowY:"auto",padding:12}}>
          {/* New project button */}
          {creating ? (
            <div style={{display:"flex",gap:8,marginBottom:8}}>
              <input
                autoFocus
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => { if(e.key==="Enter")handleCreate(); if(e.key==="Escape")setCreating(false); }}
                placeholder="Project name..."
                style={{flex:1,background:"#0d0d0f",border:"1px solid #3b82f6",borderRadius:6,color:"#f4f4f8",fontFamily:"'Geist Mono',monospace",fontSize:12,padding:"6px 10px",outline:"none"}}
              />
              <button onClick={handleCreate} style={{background:"#3b82f6",border:"none",borderRadius:6,color:"#fff",cursor:"pointer",fontFamily:"'Geist Mono',monospace",fontSize:12,padding:"6px 14px"}}>Create</button>
              <button onClick={()=>setCreating(false)} style={{background:"none",border:"1px solid rgba(255,255,255,.1)",borderRadius:6,color:"#8888a8",cursor:"pointer",fontSize:12,padding:"6px 10px"}}>Cancel</button>
            </div>
          ) : (
            <button
              onClick={() => setCreating(true)}
              style={{width:"100%",background:"none",border:"1px dashed rgba(255,255,255,.1)",borderRadius:8,color:"#4a4a64",cursor:"pointer",fontFamily:"'Geist Mono',monospace",fontSize:12,padding:"10px",marginBottom:8,transition:"all .12s",textAlign:"left"}}
              onMouseEnter={e=>{e.target.style.borderColor="rgba(59,130,246,.4)";e.target.style.color="#3b82f6"}}
              onMouseLeave={e=>{e.target.style.borderColor="rgba(255,255,255,.1)";e.target.style.color="#4a4a64"}}
            >
              + New project
            </button>
          )}

          {projects.length === 0 && (
            <div style={{textAlign:"center",color:"#4a4a64",fontSize:13,padding:"32px 0"}}>
              No saved projects yet.<br />Build something and save it here.
            </div>
          )}

          {projects.map(proj => (
            <div
              key={proj.id}
              onClick={() => loadProject(proj)}
              style={{
                background:"#16161a",border:"1px solid rgba(255,255,255,.06)",borderRadius:8,
                padding:"12px 14px",marginBottom:6,cursor:"pointer",transition:"all .12s",
                display:"flex",alignItems:"center",gap:12,
              }}
              onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,.12)";e.currentTarget.style.background="#1e1e24"}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,.06)";e.currentTarget.style.background="#16161a"}}
            >
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:600,color:"#f4f4f8",marginBottom:3,fontFamily:"'Geist',sans-serif",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{proj.name}</div>
                <div style={{fontSize:11,color:"#4a4a64",fontFamily:"'Geist Mono',monospace"}}>
                  {Object.keys(proj.files||{}).length} files · {formatRelativeTime(proj.updatedAt)}
                </div>
              </div>
              <button
                onClick={e => exportProjectAsZip(proj) || e.stopPropagation()}
                title="Export"
                style={{background:"none",border:"none",color:"#4a4a64",cursor:"pointer",fontSize:14,padding:4,borderRadius:4,transition:"color .12s"}}
                onMouseEnter={e=>{e.target.style.color="#22c55e"}}
                onMouseLeave={e=>{e.target.style.color="#4a4a64"}}
              >
                ↓
              </button>
              <button
                onClick={e => handleDelete(e, proj.id)}
                title="Delete"
                style={{background:"none",border:"none",color:"#4a4a64",cursor:"pointer",fontSize:14,padding:4,borderRadius:4,transition:"color .12s"}}
                onMouseEnter={e=>{e.target.style.color="#ef4444"}}
                onMouseLeave={e=>{e.target.style.color="#4a4a64"}}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
