from fastapi import FastAPI, Depends, Response, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select
from database import create_db_and_tables, get_session
from models import Department, Member, Project, Assignment
from schemas import SuggestRequest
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
    return session.exec(select(Department)).all()

@app.post("/members")
def create_member(member: Member, session: Session = Depends(get_session)):
    session.add(member)
    session.commit()
    session.refresh(member)
    return member

@app.get("/members")
def list_members(session: Session = Depends(get_session)):
    members = session.exec(select(Member)).all()
    result = []
    for member in members:
        assignments = session.exec(
            select(Assignment).where(Assignment.member_id == member.id)
        ).all()
        assigned_hours = sum(a.hours_per_month for a in assignments)
        data = member.model_dump()
        data["assigned_hours"] = assigned_hours
        data["available_hours"] = member.monthly_capacity_hours - assigned_hours
        result.append(data)
    return result

@app.post("/projects")
def create_project(project: Project, session: Session = Depends(get_session)):
    session.add(project)
    session.commit()
    session.refresh(project)
    return project

@app.get("/projects")
def list_projects(session: Session = Depends(get_session)):
    return session.exec(select(Project)).all()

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
        data = a.model_dump()
        data["member_name"] = member.name if member else ""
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
        assignments = session.exec(
            select(Assignment).where(Assignment.member_id == member.id)
        ).all()
        assigned_hours = sum(a.hours_per_month for a in assignments)
        available_hours = member.monthly_capacity_hours - assigned_hours

        skill_score = 50 if req.required_skill.lower() in member.skills.lower() else 0
        hour_score = min(max(available_hours, 0), req.required_hours)
        overload_penalty = -100 if available_hours < req.required_hours else 0
        score = skill_score + hour_score + overload_penalty

        suggestions.append({
            "member_id": member.id,
            "name": member.name,
            "skills": member.skills,
            "capacity_hours": member.monthly_capacity_hours,
            "assigned_hours": assigned_hours,
            "available_hours": available_hours,
            "score": score,
        })

    suggestions.sort(key=lambda x: x["score"], reverse=True)
    return suggestions

def draw_node(cell_id: str, value: str, x: int, y: int, w: int, h: int, fill: str):
    safe_value = html.escape(value).replace("\n", "&#xa;")
    return (
        f'<mxCell id="{cell_id}" value="{safe_value}" '
        f'style="rounded=1;whiteSpace=wrap;html=1;fillColor={fill};" vertex="1" parent="1">'
        f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/>'
        f'</mxCell>'
    )

def draw_edge(edge_id: str, source: str, target: str):
    return (
        f'<mxCell id="{edge_id}" edge="1" parent="1" source="{source}" target="{target}">'
        f'<mxGeometry relative="1" as="geometry"/>'
        f'</mxCell>'
    )

@app.get("/projects/{project_id}/drawio")
def export_drawio(project_id: int, session: Session = Depends(get_session)):
    project = session.get(Project, project_id)
    if not project:
        return Response("Project not found", status_code=404)

    assignments = session.exec(
        select(Assignment).where(Assignment.project_id == project_id)
    ).all()

    pm_assignments = [a for a in assignments if a.role == "PM"]
    sales_assignments = [a for a in assignments if a.role == "営業"]
    other_assignments = [a for a in assignments if a.role not in ["PM", "営業"]]

    cells = [
        '<mxCell id="0"/>',
        '<mxCell id="1" parent="0"/>',
        draw_node("project", project.name, 360, 120, 220, 60, "#dae8fc")
    ]

    # PMは体制図の一番上
    if pm_assignments:
        for i, assignment in enumerate(pm_assignments):
            member = session.get(Member, assignment.member_id)
            if not member:
                continue
            node_id = f"pm_{assignment.id}"
            cells.append(draw_node(
                node_id,
                f"PM\n{member.name}\n{assignment.hours_per_month}h/月",
                360 + (i * 240),
                20,
                220,
                70,
                "#fff2cc"
            ))
            cells.append(draw_edge(f"edge_pm_{assignment.id}", node_id, "project"))
    else:
        cells.append(draw_node("pm_empty", "PM\n未設定", 360, 20, 220, 70, "#f8cecc"))
        cells.append(draw_edge("edge_pm_empty", "pm_empty", "project"))

    # 営業は右上
    if sales_assignments:
        for i, assignment in enumerate(sales_assignments):
            member = session.get(Member, assignment.member_id)
            if not member:
                continue
            node_id = f"sales_{assignment.id}"
            cells.append(draw_node(
                node_id,
                f"営業\n{member.name}\n{assignment.hours_per_month}h/月",
                650,
                20 + (i * 90),
                220,
                70,
                "#e1d5e7"
            ))
            cells.append(draw_edge(f"edge_sales_{assignment.id}", node_id, "project"))
    else:
        cells.append(draw_node("sales_empty", "営業\n未設定", 650, 20, 220, 70, "#f8cecc"))
        cells.append(draw_edge("edge_sales_empty", "sales_empty", "project"))

    # その他役職はプロジェクトの下
    for i, assignment in enumerate(other_assignments):
        member = session.get(Member, assignment.member_id)
        if not member:
            continue
        node_id = f"member_{assignment.id}"
        x = 80 + (i % 4) * 230
        y = 240 + (i // 4) * 110
        cells.append(draw_node(
            node_id,
            f"{assignment.role}\n{member.name}\n{assignment.hours_per_month}h/月",
            x,
            y,
            200,
            80,
            "#d5e8d4"
        ))
        cells.append(draw_edge(f"edge_member_{assignment.id}", "project", node_id))

    xml = f'''<mxfile host="app.diagrams.net">
  <diagram name="{html.escape(project.name)}">
    <mxGraphModel dx="1200" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0">
      <root>
        {''.join(cells)}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>'''

    return Response(
        content=xml,
        media_type="application/xml",
        headers={"Content-Disposition": f'attachment; filename="project_{project_id}.drawio"'},
    )
