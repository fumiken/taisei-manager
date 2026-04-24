# taisei-manager
体制図のひな形を作成するツールです。

## Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Windows PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Access:

http://localhost:5173/

## 追加機能(v2)

- プロジェクトから人員を削除する機能
- 固定役職に `PM` を追加
- 固定役職に `営業` を追加
- draw.io 出力時、PMを体制図の一番上に配置
- draw.io 出力時、営業担当を右上に配置

## 追加・変更機能(v3)

- プロジェクト名は体制図の真ん中上に固定し、矢印を接続しない
- 営業からPMへ矢印を作成
- PMから他メンバーへ矢印を作成
- 部署名を変更・削除可能
- メンバー名を変更・削除可能
- プロジェクト名を変更・削除可能
- 体制図に部署名を表示
