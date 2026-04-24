import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiDelete, drawioUrl } from "./api";

const FIXED_ROLES = ["PM", "営業", "Backend", "Frontend", "Infra", "Designer", "QA", "Support", "Other"];

export default function App() {
  const [departments, setDepartments] = useState([]);
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const [departmentName, setDepartmentName] = useState("");
  const [memberForm, setMemberForm] = useState({ name: "", department_id: "", monthly_capacity_hours: 160, skills: "" });
  const [projectForm, setProjectForm] = useState({ name: "", description: "" });
  const [assignmentForm, setAssignmentForm] = useState({ member_id: "", project_id: "", role: "PM", hours_per_month: 40 });
  const [suggestForm, setSuggestForm] = useState({ required_skill: "Python", required_hours: 40 });

  async function loadAll() {
    setDepartments(await apiGet("/departments"));
    setMembers(await apiGet("/members"));
    setProjects(await apiGet("/projects"));
    setAssignments(await apiGet("/assignments"));
  }

  useEffect(() => { loadAll(); }, []);

  async function addDepartment() {
    if (!departmentName) return;
    await apiPost("/departments", { name: departmentName });
    setDepartmentName("");
    loadAll();
  }

  async function addMember() {
    await apiPost("/members", {
      ...memberForm,
      department_id: Number(memberForm.department_id),
      monthly_capacity_hours: Number(memberForm.monthly_capacity_hours),
    });
    loadAll();
  }

  async function addProject() {
    await apiPost("/projects", projectForm);
    loadAll();
  }

  async function addAssignment() {
    await apiPost("/assignments", {
      ...assignmentForm,
      member_id: Number(assignmentForm.member_id),
      project_id: Number(assignmentForm.project_id),
      hours_per_month: Number(assignmentForm.hours_per_month),
    });
    loadAll();
  }

  async function deleteAssignment(assignmentId) {
    await apiDelete(`/assignments/${assignmentId}`);
    loadAll();
  }

  async function suggest() {
    setSuggestions(await apiPost("/suggestions", {
      required_skill: suggestForm.required_skill,
      required_hours: Number(suggestForm.required_hours),
    }));
  }

  const inputStyle = { marginRight: 8, marginBottom: 8, padding: 6 };
  const sectionStyle = { border: "1px solid #ddd", padding: 16, marginBottom: 16, borderRadius: 8 };

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>体制管理ツール</h1>

      <section style={sectionStyle}>
        <h2>部署登録</h2>
        <input style={inputStyle} placeholder="部署名" value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} />
        <button onClick={addDepartment}>追加</button>
        <ul>{departments.map((d) => <li key={d.id}>{d.id}: {d.name}</li>)}</ul>
      </section>

      <section style={sectionStyle}>
        <h2>メンバー登録</h2>
        <input style={inputStyle} placeholder="名前" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} />
        <select style={inputStyle} value={memberForm.department_id} onChange={(e) => setMemberForm({ ...memberForm, department_id: e.target.value })}>
          <option value="">部署選択</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <input style={inputStyle} type="number" placeholder="月間上限工数" value={memberForm.monthly_capacity_hours} onChange={(e) => setMemberForm({ ...memberForm, monthly_capacity_hours: e.target.value })} />
        <input style={inputStyle} placeholder="スキル 例: Python,AWS" value={memberForm.skills} onChange={(e) => setMemberForm({ ...memberForm, skills: e.target.value })} />
        <button onClick={addMember}>追加</button>

        <table border="1" cellPadding="6">
          <thead><tr><th>ID</th><th>名前</th><th>スキル</th><th>上限</th><th>割当済</th><th>空き</th></tr></thead>
          <tbody>{members.map((m) => <tr key={m.id}><td>{m.id}</td><td>{m.name}</td><td>{m.skills}</td><td>{m.monthly_capacity_hours}</td><td>{m.assigned_hours}</td><td>{m.available_hours}</td></tr>)}</tbody>
        </table>
      </section>

      <section style={sectionStyle}>
        <h2>プロジェクト登録</h2>
        <input style={inputStyle} placeholder="プロジェクト名" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} />
        <input style={inputStyle} placeholder="説明" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
        <button onClick={addProject}>追加</button>
        <ul>{projects.map((p) => <li key={p.id}>{p.id}: {p.name} <a href={drawioUrl(p.id)}>draw.io出力</a></li>)}</ul>
      </section>

      <section style={sectionStyle}>
        <h2>アサイン登録</h2>
        <select style={inputStyle} value={assignmentForm.project_id} onChange={(e) => setAssignmentForm({ ...assignmentForm, project_id: e.target.value })}>
          <option value="">プロジェクト選択</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select style={inputStyle} value={assignmentForm.member_id} onChange={(e) => setAssignmentForm({ ...assignmentForm, member_id: e.target.value })}>
          <option value="">メンバー選択</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select style={inputStyle} value={assignmentForm.role} onChange={(e) => setAssignmentForm({ ...assignmentForm, role: e.target.value })}>
          {FIXED_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
        </select>
        <input style={inputStyle} type="number" value={assignmentForm.hours_per_month} onChange={(e) => setAssignmentForm({ ...assignmentForm, hours_per_month: e.target.value })} />
        <button onClick={addAssignment}>追加</button>

        <h3>プロジェクト別アサイン一覧</h3>
        <table border="1" cellPadding="6">
          <thead>
            <tr>
              <th>ID</th>
              <th>プロジェクト</th>
              <th>メンバー</th>
              <th>役職</th>
              <th>工数</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((a) => (
              <tr key={a.id}>
                <td>{a.id}</td>
                <td>{a.project_name || a.project_id}</td>
                <td>{a.member_name || a.member_id}</td>
                <td>{a.role}</td>
                <td>{a.hours_per_month}h/月</td>
                <td><button onClick={() => deleteAssignment(a.id)}>削除</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={sectionStyle}>
        <h2>人員提案</h2>
        <input style={inputStyle} placeholder="必要スキル" value={suggestForm.required_skill} onChange={(e) => setSuggestForm({ ...suggestForm, required_skill: e.target.value })} />
        <input style={inputStyle} type="number" value={suggestForm.required_hours} onChange={(e) => setSuggestForm({ ...suggestForm, required_hours: e.target.value })} />
        <button onClick={suggest}>候補を出す</button>
        <table border="1" cellPadding="6">
          <thead><tr><th>名前</th><th>スキル</th><th>空き工数</th><th>スコア</th></tr></thead>
          <tbody>{suggestions.map((s) => <tr key={s.member_id}><td>{s.name}</td><td>{s.skills}</td><td>{s.available_hours}</td><td>{s.score}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
