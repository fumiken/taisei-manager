import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut, apiDelete, drawioUrl } from "./api";

const FIXED_ROLES = ["PM", "営業", "Backend", "Frontend", "Infra", "Designer", "QA", "Support", "Other"];

export default function App() {
  const [departments, setDepartments] = useState([]);
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [message, setMessage] = useState("");

  const [departmentName, setDepartmentName] = useState("");
  const [memberForm, setMemberForm] = useState({ name: "", department_id: "", monthly_capacity_hours: 160, skills: "" });
  const [projectForm, setProjectForm] = useState({ name: "", description: "" });
  const [assignmentForm, setAssignmentForm] = useState({ member_id: "", project_id: "", role: "PM", hours_per_month: 40 });
  const [suggestForm, setSuggestForm] = useState({ required_skill: "Python", required_hours: 40 });

  const [editingDepartment, setEditingDepartment] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [editingProject, setEditingProject] = useState(null);

  async function run(action) {
    try {
      setMessage("");
      await action();
      await loadAll();
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function loadAll() {
    setDepartments(await apiGet("/departments"));
    setMembers(await apiGet("/members"));
    setProjects(await apiGet("/projects"));
    setAssignments(await apiGet("/assignments"));
  }

  useEffect(() => { loadAll().catch(e => setMessage(e.message)); }, []);

  const inputStyle = { marginRight: 8, marginBottom: 8, padding: 6 };
  const sectionStyle = { border: "1px solid #ddd", padding: 16, marginBottom: 16, borderRadius: 8 };
  const tableStyle = { borderCollapse: "collapse", marginTop: 8, width: "100%" };

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>体制管理ツール</h1>
      {message && <pre style={{ background: "#fee", padding: 12, whiteSpace: "pre-wrap" }}>{message}</pre>}

      <section style={sectionStyle}>
        <h2>部署登録・編集・削除</h2>
        <input style={inputStyle} placeholder="部署名" value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} />
        <button onClick={() => run(async () => {
          if (!departmentName) return;
          await apiPost("/departments", { name: departmentName });
          setDepartmentName("");
        })}>追加</button>

        <table border="1" cellPadding="6" style={tableStyle}>
          <thead><tr><th>ID</th><th>部署名</th><th>操作</th></tr></thead>
          <tbody>{departments.map((d) => (
            <tr key={d.id}>
              <td>{d.id}</td>
              <td>
                {editingDepartment?.id === d.id ? (
                  <input value={editingDepartment.name} onChange={(e) => setEditingDepartment({ ...editingDepartment, name: e.target.value })} />
                ) : d.name}
              </td>
              <td>
                {editingDepartment?.id === d.id ? (
                  <>
                    <button onClick={() => run(async () => { await apiPut(`/departments/${d.id}`, { name: editingDepartment.name }); setEditingDepartment(null); })}>保存</button>
                    <button onClick={() => setEditingDepartment(null)}>キャンセル</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => setEditingDepartment(d)}>編集</button>
                    <button onClick={() => run(async () => await apiDelete(`/departments/${d.id}`))}>削除</button>
                  </>
                )}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      <section style={sectionStyle}>
        <h2>メンバー登録・編集・削除</h2>
        <input style={inputStyle} placeholder="名前" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} />
        <select style={inputStyle} value={memberForm.department_id} onChange={(e) => setMemberForm({ ...memberForm, department_id: e.target.value })}>
          <option value="">部署選択</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <input style={inputStyle} type="number" placeholder="月間上限工数" value={memberForm.monthly_capacity_hours} onChange={(e) => setMemberForm({ ...memberForm, monthly_capacity_hours: e.target.value })} />
        <input style={inputStyle} placeholder="スキル 例: Python,AWS" value={memberForm.skills} onChange={(e) => setMemberForm({ ...memberForm, skills: e.target.value })} />
        <button onClick={() => run(async () => {
          await apiPost("/members", { ...memberForm, department_id: Number(memberForm.department_id), monthly_capacity_hours: Number(memberForm.monthly_capacity_hours) });
          setMemberForm({ name: "", department_id: "", monthly_capacity_hours: 160, skills: "" });
        })}>追加</button>

        <table border="1" cellPadding="6" style={tableStyle}>
          <thead><tr><th>ID</th><th>名前</th><th>部署</th><th>スキル</th><th>上限</th><th>割当済</th><th>空き</th><th>操作</th></tr></thead>
          <tbody>{members.map((m) => (
            <tr key={m.id}>
              <td>{m.id}</td>
              <td>{editingMember?.id === m.id ? <input value={editingMember.name} onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })} /> : m.name}</td>
              <td>{editingMember?.id === m.id ? (
                <select value={editingMember.department_id} onChange={(e) => setEditingMember({ ...editingMember, department_id: e.target.value })}>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              ) : m.department_name}</td>
              <td>{editingMember?.id === m.id ? <input value={editingMember.skills} onChange={(e) => setEditingMember({ ...editingMember, skills: e.target.value })} /> : m.skills}</td>
              <td>{editingMember?.id === m.id ? <input type="number" value={editingMember.monthly_capacity_hours} onChange={(e) => setEditingMember({ ...editingMember, monthly_capacity_hours: e.target.value })} /> : m.monthly_capacity_hours}</td>
              <td>{m.assigned_hours}</td>
              <td>{m.available_hours}</td>
              <td>
                {editingMember?.id === m.id ? (
                  <>
                    <button onClick={() => run(async () => { await apiPut(`/members/${m.id}`, { ...editingMember, department_id: Number(editingMember.department_id), monthly_capacity_hours: Number(editingMember.monthly_capacity_hours) }); setEditingMember(null); })}>保存</button>
                    <button onClick={() => setEditingMember(null)}>キャンセル</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => setEditingMember(m)}>編集</button>
                    <button onClick={() => run(async () => await apiDelete(`/members/${m.id}`))}>削除</button>
                  </>
                )}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      <section style={sectionStyle}>
        <h2>プロジェクト登録・編集・削除</h2>
        <input style={inputStyle} placeholder="プロジェクト名" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} />
        <input style={inputStyle} placeholder="説明" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
        <button onClick={() => run(async () => {
          await apiPost("/projects", projectForm);
          setProjectForm({ name: "", description: "" });
        })}>追加</button>

        <table border="1" cellPadding="6" style={tableStyle}>
          <thead><tr><th>ID</th><th>プロジェクト名</th><th>説明</th><th>draw.io</th><th>操作</th></tr></thead>
          <tbody>{projects.map((p) => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{editingProject?.id === p.id ? <input value={editingProject.name} onChange={(e) => setEditingProject({ ...editingProject, name: e.target.value })} /> : p.name}</td>
              <td>{editingProject?.id === p.id ? <input value={editingProject.description || ""} onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })} /> : p.description}</td>
              <td><a href={drawioUrl(p.id)}>出力</a></td>
              <td>
                {editingProject?.id === p.id ? (
                  <>
                    <button onClick={() => run(async () => { await apiPut(`/projects/${p.id}`, { name: editingProject.name, description: editingProject.description }); setEditingProject(null); })}>保存</button>
                    <button onClick={() => setEditingProject(null)}>キャンセル</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => setEditingProject(p)}>編集</button>
                    <button onClick={() => run(async () => await apiDelete(`/projects/${p.id}`))}>削除</button>
                  </>
                )}
              </td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      <section style={sectionStyle}>
        <h2>アサイン登録・削除</h2>
        <select style={inputStyle} value={assignmentForm.project_id} onChange={(e) => setAssignmentForm({ ...assignmentForm, project_id: e.target.value })}>
          <option value="">プロジェクト選択</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select style={inputStyle} value={assignmentForm.member_id} onChange={(e) => setAssignmentForm({ ...assignmentForm, member_id: e.target.value })}>
          <option value="">メンバー選択</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}（{m.department_name}）</option>)}
        </select>
        <select style={inputStyle} value={assignmentForm.role} onChange={(e) => setAssignmentForm({ ...assignmentForm, role: e.target.value })}>
          {FIXED_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
        </select>
        <input style={inputStyle} type="number" value={assignmentForm.hours_per_month} onChange={(e) => setAssignmentForm({ ...assignmentForm, hours_per_month: e.target.value })} />
        <button onClick={() => run(async () => {
          await apiPost("/assignments", { ...assignmentForm, member_id: Number(assignmentForm.member_id), project_id: Number(assignmentForm.project_id), hours_per_month: Number(assignmentForm.hours_per_month) });
        })}>追加</button>

        <table border="1" cellPadding="6" style={tableStyle}>
          <thead><tr><th>ID</th><th>プロジェクト</th><th>メンバー</th><th>部署</th><th>役職</th><th>工数</th><th>操作</th></tr></thead>
          <tbody>{assignments.map((a) => (
            <tr key={a.id}>
              <td>{a.id}</td><td>{a.project_name}</td><td>{a.member_name}</td><td>{a.department_name}</td><td>{a.role}</td><td>{a.hours_per_month}h/月</td>
              <td><button onClick={() => run(async () => await apiDelete(`/assignments/${a.id}`))}>削除</button></td>
            </tr>
          ))}</tbody>
        </table>
      </section>

      <section style={sectionStyle}>
        <h2>人員提案</h2>
        <input style={inputStyle} placeholder="必要スキル" value={suggestForm.required_skill} onChange={(e) => setSuggestForm({ ...suggestForm, required_skill: e.target.value })} />
        <input style={inputStyle} type="number" value={suggestForm.required_hours} onChange={(e) => setSuggestForm({ ...suggestForm, required_hours: e.target.value })} />
        <button onClick={() => run(async () => {
          setSuggestions(await apiPost("/suggestions", { required_skill: suggestForm.required_skill, required_hours: Number(suggestForm.required_hours) }));
        })}>候補を出す</button>
        <table border="1" cellPadding="6" style={tableStyle}>
          <thead><tr><th>名前</th><th>部署</th><th>スキル</th><th>空き工数</th><th>スコア</th></tr></thead>
          <tbody>{suggestions.map((s) => <tr key={s.member_id}><td>{s.name}</td><td>{s.department_name}</td><td>{s.skills}</td><td>{s.available_hours}</td><td>{s.score}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
