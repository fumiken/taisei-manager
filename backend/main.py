from fastapi import FastAPI, Depends, Response, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select
from database import create_db_and_tables, get_session
from models import Department, Member, Project, Assignment
from schemas import SuggestRequest, DepartmentUpdate, ProjectUpdate, MemberUpdate
import html

app = FastAPI(title="Taisei Manager")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FIXED_ROLES = ["PM", "営業", "Backend", "Frontend", "Infra", "Designer", "QA", "Support", "Other"]

@app.on_event("startup")
def on_startup():
    create_db_and_tables()

@app.get("/")
def root():
    return {"message": "Taisei Manager API running"}

@app.get("/roles")
def list_roles():
    return FIXED_ROLES

@app.post("/departments")
def create_department(dept: Department, session: Session = Depends(get_session)):
    session.add(dept)
    session.commit()
    session.refresh(dept)
    return dept

@app.get("/departments")
def list_departments(session: Session = Depends(get_session)):
    return session.exec(select(Department).order_by(Department.company_name, Department.name)).all()

@app.put("/departments/{department_id}")
def update_department(department_id: int, payload: DepartmentUpdate, session: Session = Depends(get_session)):
    dept = session.get(Department, department_id)
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    dept.company_name = payload.company_name
    dept.name = payload.name
    session.add(dept)
    session.commit()
    session.refresh(dept)
    return dept

@app.delete("/departments/{department_id}")
def delete_department(department_id: int, session: Session = Depends(get_session)):
    members = session.exec(select(Member).where(Member.department_id == department_id)).all()
    if members:
        raise HTTPException(status_code=400, detail="この会社・部署に所属するメンバーがいるため削除できません")
    dept = session.get(Department, department_id)
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    session.delete(dept)
    session.commit()
    return {"deleted": True, "department_id": department_id}

@app.post("/members")
def create_member(member: Member, session: Session = Depends(get_session)):
    dept = session.get(Department, member.department_id)
    if not dept:
        raise HTTPException(status_code=400, detail="指定された会社・部署が存在しません")
    session.add(member)
    session.commit()
    session.refresh(member)
    return member

@app.get("/members")
def list_members(session: Session = Depends(get_session)):
    members = session.exec(select(Member)).all()
    result = []
    for member in members:
        assignments = session.exec(select(Assignment).where(Assignment.member_id == member.id)).all()
        assigned_hours = sum(a.hours_per_month for a in assignments)
        dept = session.get(Department, member.department_id)
        data = member.model_dump()
        data["company_name"] = dept.company_name if dept else ""
        data["department_name"] = dept.name if dept else ""
        data["assigned_hours"] = assigned_hours
        data["available_hours"] = member.monthly_capacity_hours - assigned_hours
        result.append(data)
    return result

@app.put("/members/{member_id}")
def update_member(member_id: int, payload: MemberUpdate, session: Session = Depends(get_session)):
    member = session.get(Member, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    update_data = payload.model_dump(exclude_unset=True)
    if "department_id" in update_data:
        dept = session.get(Department, update_data["department_id"])
        if not dept:
            raise HTTPException(status_code=400, detail="指定された会社・部署が存在しません")
    for key, value in update_data.items():
        setattr(member, key, value)
    session.add(member)
    session.commit()
    session.refresh(member)
    return member

@app.delete("/members/{member_id}")
def delete_member(member_id: int, session: Session = Depends(get_session)):
    assignments = session.exec(select(Assignment).where(Assignment.member_id == member_id)).all()
    for a in assignments:
        session.delete(a)
    member = session.get(Member, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    session.delete(member)
    session.commit()
    return {"deleted": True, "member_id": member_id}

@app.post("/projects")
def create_project(project: Project, session: Session = Depends(get_session)):
    session.add(project)
    session.commit()
    session.refresh(project)
    return project

@app.get("/projects")
def list_projects(session: Session = Depends(get_session)):
    return session.exec(select(Project)).all()

@app.put("/projects/{project_id}")
def update_project(project_id: int, payload: ProjectUpdate, session: Session = Depends(get_session)):
    project = session.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(project, key, value)
    session.add(project)
    session.commit()
    session.refresh(project)
    return project

@app.delete("/projects/{project_id}")
def delete_project(project_id: int, session: Session = Depends(get_session)):
    assignments = session.exec(select(Assignment).where(Assignment.project_id == project_id)).all()
    for a in assignments:
        session.delete(a)
    project = session.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    session.delete(project)
    session.commit()
    return {"deleted": True, "project_id": project_id}

@app.post("/assignments")
def create_assignment(assignment: Assignment, session: Session = Depends(get_session)):
    session.add(assignment)
    session.commit()
    session.refresh(assignment)
    return assignment

@app.get("/assignments")
def list_assignments(session: Session = Depends(get_session)):
    assignments = session.exec(select(Assignment)).all()
    result = []
    for a in assignments:
        member = session.get(Member, a.member_id)
        project = session.get(Project, a.project_id)
        dept = session.get(Department, member.department_id) if member else None
        data = a.model_dump()
        data["member_name"] = member.name if member else ""
        data["company_name"] = dept.company_name if dept else ""
        data["position_name"] = member.position_name if member else ""
        data["department_name"] = dept.name if dept else ""
        data["project_name"] = project.name if project else ""
        result.append(data)
    return result

@app.delete("/assignments/{assignment_id}")
def delete_assignment(assignment_id: int, session: Session = Depends(get_session)):
    assignment = session.get(Assignment, assignment_id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    session.delete(assignment)
    session.commit()
    return {"deleted": True, "assignment_id": assignment_id}

@app.post("/suggestions")
def suggest_members(req: SuggestRequest, session: Session = Depends(get_session)):
    members = session.exec(select(Member)).all()
    suggestions = []
    for member in members:
        assignments = session.exec(select(Assignment).where(Assignment.member_id == member.id)).all()
        assigned_hours = sum(a.hours_per_month for a in assignments)
        available_hours = member.monthly_capacity_hours - assigned_hours
        dept = session.get(Department, member.department_id)
        skill_score = 50 if req.required_skill.lower() in member.skills.lower() else 0
        hour_score = min(max(available_hours, 0), req.required_hours)
        overload_penalty = -100 if available_hours < req.required_hours else 0
        suggestions.append({
            "member_id": member.id,
            "name": member.name,
            "company_name": dept.company_name if dept else "",
            "position_name": member.position_name,
            "department_name": dept.name if dept else "",
            "skills": member.skills,
            "capacity_hours": member.monthly_capacity_hours,
            "assigned_hours": assigned_hours,
            "available_hours": available_hours,
            "score": skill_score + hour_score + overload_penalty,
        })
    suggestions.sort(key=lambda x: x["score"], reverse=True)
    return suggestions

def draw_node(cell_id: str, value: str, x: int, y: int, w: int, h: int, fill: str, dashed: bool = False):
    safe_value = html.escape(value).replace("\n", "&#xa;")
    dashed_style = "dashed=1;" if dashed else ""
    return (
        f'<mxCell id="{cell_id}" value="{safe_value}" '
        f'style="rounded=1;whiteSpace=wrap;html=1;{dashed_style}fillColor={fill};" vertex="1" parent="1">'
        f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/>'
        f'</mxCell>'
    )

def draw_edge(edge_id: str, source: str, target: str):
    return (
        f'<mxCell id="{edge_id}" edge="1" parent="1" source="{source}" target="{target}" '
        f'style="endArrow=classic;html=1;rounded=0;">'
        f'<mxGeometry relative="1" as="geometry"/>'
        f'</mxCell>'
    )

def member_label(role: str, member: Member, dept: Department | None, hours: int):
    return (
        f"役割: {role}\n"
        f"氏名: {member.name}\n"
        f"会社: {dept.company_name if dept else ''}\n"
        f"役職: {member.position_name}\n"
        f"部署: {dept.name if dept else ''}\n"
        f"{hours}h/月"
    )

@app.get("/projects/{project_id}/drawio")
def export_drawio(project_id: int, session: Session = Depends(get_session)):
    project = session.get(Project, project_id)
    if not project:
        return Response("Project not found", status_code=404)

    assignments = session.exec(select(Assignment).where(Assignment.project_id == project_id)).all()
    pm_assignments = [a for a in assignments if a.role == "PM"]
    sales_assignments = [a for a in assignments if a.role == "営業"]
    other_assignments = [a for a in assignments if a.role not in ["PM", "営業"]]

    cells = [
        '<mxCell id="0"/>',
        '<mxCell id="1" parent="0"/>',
        draw_node("project_title", f"プロジェクト\n{project.name}", 390, 20, 300, 70, "#dae8fc"),
    ]

    pm_node_ids = []
    if pm_assignments:
        for i, assignment in enumerate(pm_assignments):
            member = session.get(Member, assignment.member_id)
            if not member:
                continue
            dept = session.get(Department, member.department_id)
            node_id = f"pm_{assignment.id}"
            pm_node_ids.append(node_id)
            cells.append(draw_node(node_id, member_label("PM", member, dept, assignment.hours_per_month), 390 + i * 260, 130, 240, 140, "#fff2cc"))
    else:
        pm_node_ids.append("pm_empty")
        cells.append(draw_node("pm_empty", "役割: PM\n未設定", 420, 140, 240, 90, "#f8cecc", dashed=True))

    if sales_assignments:
        for i, assignment in enumerate(sales_assignments):
            member = session.get(Member, assignment.member_id)
            if not member:
                continue
            dept = session.get(Department, member.department_id)
            node_id = f"sales_{assignment.id}"
            cells.append(draw_node(node_id, member_label("営業", member, dept, assignment.hours_per_month), 770, 120 + i * 150, 250, 140, "#e1d5e7"))
            for pm_node_id in pm_node_ids:
                cells.append(draw_edge(f"edge_sales_{assignment.id}_{pm_node_id}", node_id, pm_node_id))
    else:
        cells.append(draw_node("sales_empty", "役割: 営業\n未設定", 770, 130, 250, 90, "#f8cecc", dashed=True))
        for pm_node_id in pm_node_ids:
            cells.append(draw_edge(f"edge_sales_empty_{pm_node_id}", "sales_empty", pm_node_id))

    for i, assignment in enumerate(other_assignments):
        member = session.get(Member, assignment.member_id)
        if not member:
            continue
        dept = session.get(Department, member.department_id)
        node_id = f"member_{assignment.id}"
        x = 60 + (i % 4) * 270
        y = 340 + (i // 4) * 170
        cells.append(draw_node(node_id, member_label(assignment.role, member, dept, assignment.hours_per_month), x, y, 250, 140, "#d5e8d4"))
        for pm_node_id in pm_node_ids:
            cells.append(draw_edge(f"edge_pm_{pm_node_id}_member_{assignment.id}", pm_node_id, node_id))

    xml = f'''<mxfile host="app.diagrams.net">
  <diagram name="{html.escape(project.name)}">
    <mxGraphModel dx="1300" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1400" pageHeight="1000" math="0" shadow="0">
      <root>
        {''.join(cells)}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>'''
    return Response(content=xml, media_type="application/xml", headers={"Content-Disposition": f'attachment; filename="project_{project_id}.drawio"'})
