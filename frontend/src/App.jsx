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

  const [departmentForm, setDepartmentForm] = useState({ company_name: "", name: "" });
  const [memberForm, setMemberForm] = useState({
    name: "",
    department_id: "",
    position_name: "",
    monthly_capacity_hours: 160,
    skills: "",
  });
  const [projectForm, setProjectForm] = useState({ name: "", description: "" });
  const [assignmentForm, setAssignmentForm] = useState({ member_id: "", project_id: "", role: "PM", hours_per_month: 40 });
  const [suggestForm, setSuggestForm] = useState({ required_skill: "Python", required_hours: 40 });

  const [editingDepartment, setEditingDepartment] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [editingProject, setEditingProject] = useState(null);

  async function loadAll() {
    setDepartments(await apiGet("/departments"));
    setMembers(await apiGet("/members"));
    setProjects(await apiGet("/projects"));
    setAssignments(await apiGet("/assignments"));
  }

  async function run(action) {
    try {
      setMessage("");
      await action();
      await loadAll();
    } catch (e) {
      setMessage(e.message);
    }
  }

  useEffect(() => { loadAll().catch(e => setMessage(e.message)); }, []);

  const memberPayload = (m) => ({
    ...m,
    department_id: Number(m.department_id),
    monthly_capacity_hours: Number(m.monthly_capacity_hours),
  });

  const deptLabel = (d) => `${d.company_name} / ${d.name}`;

  return (
    <div>
      <nav className="navbar navbar-dark bg-primary mb-4">
        <div className="container-fluid">
          <span className="navbar-brand mb-0 h1">体制管理ツール</span>
        </div>
      </nav>

      <main className="container-fluid px-4">
        {message && <div className="alert alert-danger"><pre className="mb-0">{message}</pre></div>}

        <div className="row g-4">
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-header fw-bold">会社名・部署名登録・編集・削除</div>
              <div className="card-body">
                <div className="row g-2 mb-3">
                  <div className="col-md-4">
                    <input className="form-control" placeholder="会社名" value={departmentForm.company_name} onChange={(e) => setDepartmentForm({ ...departmentForm, company_name: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <input className="form-control" placeholder="部署名" value={departmentForm.name} onChange={(e) => setDepartmentForm({ ...departmentForm, name: e.target.value })} />
                  </div>
                  <div className="col-md-2 d-grid">
                    <button className="btn btn-primary" onClick={() => run(async () => {
                      if (!departmentForm.company_name || !departmentForm.name) return;
                      await apiPost("/departments", departmentForm);
                      setDepartmentForm({ company_name: "", name: "" });
                    })}>追加</button>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="table table-sm table-bordered align-middle">
                    <thead className="table-light"><tr><th>ID</th><th>会社名</th><th>部署名</th><th>操作</th></tr></thead>
                    <tbody>{departments.map((d) => (
                      <tr key={d.id}>
                        <td>{d.id}</td>
                        <td>{editingDepartment?.id === d.id ? <input className="form-control form-control-sm" value={editingDepartment.company_name} onChange={(e) => setEditingDepartment({ ...editingDepartment, company_name: e.target.value })} /> : d.company_name}</td>
                        <td>{editingDepartment?.id === d.id ? <input className="form-control form-control-sm" value={editingDepartment.name} onChange={(e) => setEditingDepartment({ ...editingDepartment, name: e.target.value })} /> : d.name}</td>
                        <td>
                          {editingDepartment?.id === d.id ? (
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-success" onClick={() => run(async () => { await apiPut(`/departments/${d.id}`, { company_name: editingDepartment.company_name, name: editingDepartment.name }); setEditingDepartment(null); })}>保存</button>
                              <button className="btn btn-secondary" onClick={() => setEditingDepartment(null)}>取消</button>
                            </div>
                          ) : (
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-outline-primary" onClick={() => setEditingDepartment(d)}>編集</button>
                              <button className="btn btn-outline-danger" onClick={() => run(async () => await apiDelete(`/departments/${d.id}`))}>削除</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-header fw-bold">メンバー登録・編集・削除</div>
              <div className="card-body">
                <div className="row g-2 mb-3">
                  <div className="col-md-2"><input className="form-control" placeholder="名前" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} /></div>
                  <div className="col-md-3">
                    <select className="form-select" value={memberForm.department_id} onChange={(e) => setMemberForm({ ...memberForm, department_id: e.target.value })}>
                      <option value="">会社・部署選択</option>
                      {departments.map((d) => <option key={d.id} value={d.id}>{deptLabel(d)}</option>)}
                    </select>
                  </div>
                  <div className="col-md-2"><input className="form-control" placeholder="役職名 例: 社長" value={memberForm.position_name} onChange={(e) => setMemberForm({ ...memberForm, position_name: e.target.value })} /></div>
                  <div className="col-md-1"><input className="form-control" type="number" placeholder="上限" value={memberForm.monthly_capacity_hours} onChange={(e) => setMemberForm({ ...memberForm, monthly_capacity_hours: e.target.value })} /></div>
                  <div className="col-md-3"><input className="form-control" placeholder="スキル" value={memberForm.skills} onChange={(e) => setMemberForm({ ...memberForm, skills: e.target.value })} /></div>
                  <div className="col-md-1 d-grid"><button className="btn btn-primary" onClick={() => run(async () => {
                    await apiPost("/members", memberPayload(memberForm));
                    setMemberForm({ name: "", department_id: "", position_name: "", monthly_capacity_hours: 160, skills: "" });
                  })}>追加</button></div>
                </div>

                <div className="table-responsive">
                  <table className="table table-sm table-bordered align-middle">
                    <thead className="table-light"><tr><th>ID</th><th>名前</th><th>会社名</th><th>部署名</th><th>役職名</th><th>スキル</th><th>上限</th><th>割当</th><th>空き</th><th>操作</th></tr></thead>
                    <tbody>{members.map((m) => (
                      <tr key={m.id}>
                        <td>{m.id}</td>
                        <td>{editingMember?.id === m.id ? <input className="form-control form-control-sm" value={editingMember.name} onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })} /> : m.name}</td>
                        <td>{m.company_name}</td>
                        <td>{editingMember?.id === m.id ? (
                          <select className="form-select form-select-sm" value={editingMember.department_id} onChange={(e) => setEditingMember({ ...editingMember, department_id: e.target.value })}>
                            {departments.map((d) => <option key={d.id} value={d.id}>{deptLabel(d)}</option>)}
                          </select>
                        ) : m.department_name}</td>
                        <td>{editingMember?.id === m.id ? <input className="form-control form-control-sm" value={editingMember.position_name || ""} onChange={(e) => setEditingMember({ ...editingMember, position_name: e.target.value })} /> : m.position_name}</td>
                        <td>{editingMember?.id === m.id ? <input className="form-control form-control-sm" value={editingMember.skills} onChange={(e) => setEditingMember({ ...editingMember, skills: e.target.value })} /> : m.skills}</td>
                        <td>{editingMember?.id === m.id ? <input className="form-control form-control-sm" type="number" value={editingMember.monthly_capacity_hours} onChange={(e) => setEditingMember({ ...editingMember, monthly_capacity_hours: e.target.value })} /> : m.monthly_capacity_hours}</td>
                        <td>{m.assigned_hours}</td>
                        <td>{m.available_hours}</td>
                        <td>
                          {editingMember?.id === m.id ? (
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-success" onClick={() => run(async () => { await apiPut(`/members/${m.id}`, memberPayload(editingMember)); setEditingMember(null); })}>保存</button>
                              <button className="btn btn-secondary" onClick={() => setEditingMember(null)}>取消</button>
                            </div>
                          ) : (
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-outline-primary" onClick={() => setEditingMember(m)}>編集</button>
                              <button className="btn btn-outline-danger" onClick={() => run(async () => await apiDelete(`/members/${m.id}`))}>削除</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-6">
            <div className="card shadow-sm">
              <div className="card-header fw-bold">プロジェクト登録・編集・削除</div>
              <div className="card-body">
                <div className="row g-2 mb-3">
                  <div className="col-md-4"><input className="form-control" placeholder="プロジェクト名" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} /></div>
                  <div className="col-md-6"><input className="form-control" placeholder="説明" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} /></div>
                  <div className="col-md-2 d-grid"><button className="btn btn-primary" onClick={() => run(async () => { await apiPost("/projects", projectForm); setProjectForm({ name: "", description: "" }); })}>追加</button></div>
                </div>

                <div className="table-responsive">
                  <table className="table table-sm table-bordered align-middle">
                    <thead className="table-light"><tr><th>ID</th><th>プロジェクト名</th><th>説明</th><th>draw.io</th><th>操作</th></tr></thead>
                    <tbody>{projects.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td>
                        <td>{editingProject?.id === p.id ? <input className="form-control form-control-sm" value={editingProject.name} onChange={(e) => setEditingProject({ ...editingProject, name: e.target.value })} /> : p.name}</td>
                        <td>{editingProject?.id === p.id ? <input className="form-control form-control-sm" value={editingProject.description || ""} onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })} /> : p.description}</td>
                        <td><a className="btn btn-sm btn-outline-success" href={drawioUrl(p.id)}>出力</a></td>
                        <td>
                          {editingProject?.id === p.id ? (
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-success" onClick={() => run(async () => { await apiPut(`/projects/${p.id}`, { name: editingProject.name, description: editingProject.description }); setEditingProject(null); })}>保存</button>
                              <button className="btn btn-secondary" onClick={() => setEditingProject(null)}>取消</button>
                            </div>
                          ) : (
                            <div className="btn-group btn-group-sm">
                              <button className="btn btn-outline-primary" onClick={() => setEditingProject(p)}>編集</button>
                              <button className="btn btn-outline-danger" onClick={() => run(async () => await apiDelete(`/projects/${p.id}`))}>削除</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-6">
            <div className="card shadow-sm">
              <div className="card-header fw-bold">アサイン登録・削除</div>
              <div className="card-body">
                <div className="row g-2 mb-3">
                  <div className="col-md-3">
                    <select className="form-select" value={assignmentForm.project_id} onChange={(e) => setAssignmentForm({ ...assignmentForm, project_id: e.target.value })}>
                      <option value="">プロジェクト選択</option>
                      {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <select className="form-select" value={assignmentForm.member_id} onChange={(e) => setAssignmentForm({ ...assignmentForm, member_id: e.target.value })}>
                      <option value="">メンバー選択</option>
                      {members.map((m) => <option key={m.id} value={m.id}>{m.name}（{m.company_name}/{m.department_name}/{m.position_name}）</option>)}
                    </select>
                  </div>
                  <div className="col-md-2">
                    <select className="form-select" value={assignmentForm.role} onChange={(e) => setAssignmentForm({ ...assignmentForm, role: e.target.value })}>
                      {FIXED_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                  </div>
                  <div className="col-md-2"><input className="form-control" type="number" value={assignmentForm.hours_per_month} onChange={(e) => setAssignmentForm({ ...assignmentForm, hours_per_month: e.target.value })} /></div>
                  <div className="col-md-2 d-grid"><button className="btn btn-primary" onClick={() => run(async () => {
                    await apiPost("/assignments", { ...assignmentForm, member_id: Number(assignmentForm.member_id), project_id: Number(assignmentForm.project_id), hours_per_month: Number(assignmentForm.hours_per_month) });
                  })}>追加</button></div>
                </div>

                <div className="table-responsive">
                  <table className="table table-sm table-bordered align-middle">
                    <thead className="table-light"><tr><th>ID</th><th>プロジェクト</th><th>メンバー</th><th>会社</th><th>部署</th><th>役職</th><th>役割</th><th>工数</th><th>操作</th></tr></thead>
                    <tbody>{assignments.map((a) => (
                      <tr key={a.id}>
                        <td>{a.id}</td><td>{a.project_name}</td><td>{a.member_name}</td><td>{a.company_name}</td><td>{a.department_name}</td><td>{a.position_name}</td><td><span className="badge text-bg-info">{a.role}</span></td><td>{a.hours_per_month}h/月</td>
                        <td><button className="btn btn-sm btn-outline-danger" onClick={() => run(async () => await apiDelete(`/assignments/${a.id}`))}>削除</button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12">
            <div className="card shadow-sm mb-4">
              <div className="card-header fw-bold">人員提案</div>
              <div className="card-body">
                <div className="row g-2 mb-3">
                  <div className="col-md-3"><input className="form-control" placeholder="必要スキル" value={suggestForm.required_skill} onChange={(e) => setSuggestForm({ ...suggestForm, required_skill: e.target.value })} /></div>
                  <div className="col-md-2"><input className="form-control" type="number" value={suggestForm.required_hours} onChange={(e) => setSuggestForm({ ...suggestForm, required_hours: e.target.value })} /></div>
                  <div className="col-md-2 d-grid"><button className="btn btn-primary" onClick={() => run(async () => {
                    setSuggestions(await apiPost("/suggestions", { required_skill: suggestForm.required_skill, required_hours: Number(suggestForm.required_hours) }));
                  })}>候補を出す</button></div>
                </div>

                <div className="table-responsive">
                  <table className="table table-sm table-bordered align-middle">
                    <thead className="table-light"><tr><th>名前</th><th>会社</th><th>部署</th><th>役職</th><th>スキル</th><th>空き工数</th><th>スコア</th></tr></thead>
                    <tbody>{suggestions.map((s) => <tr key={s.member_id}><td>{s.name}</td><td>{s.company_name}</td><td>{s.department_name}</td><td>{s.position_name}</td><td>{s.skills}</td><td>{s.available_hours}</td><td>{s.score}</td></tr>)}</tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
