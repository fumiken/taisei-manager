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

## 操作画面のイメージ画像

![操作画面のイメージ画像](images/操作画面イメージ.png)

## 体制図のひな形出力のイメージ画像（draw.io）

![体制図のひな形出力のイメージ画像](images/出力イメージ.png)

## 追加機能(v0.2)

- プロジェクトから人員を削除する機能
- 固定役職に `PM` を追加
- 固定役職に `営業` を追加
- draw.io 出力時、PMを体制図の一番上に配置
- draw.io 出力時、営業担当を右上に配置

## 追加・変更機能(v0.3)

- プロジェクト名は体制図の真ん中上に固定し、矢印を接続しない
- 営業からPMへ矢印を作成
- PMから他メンバーへ矢印を作成
- 部署名を変更・削除可能
- メンバー名を変更・削除可能
- プロジェクト名を変更・削除可能
- 体制図に部署名を表示

## 追加・変更機能(v0.4)

- 画面上のプロジェクト内アサインの「役職」表記を「役割」に変更
- メンバー項目に `会社名` を追加
- メンバー項目に `役職名` を追加
- 例: 社長、取締役、部長、課長、一般社員などをメンバー登録時に入力可能
- 会社名・役職名はメンバー編集で変更可能
- メンバー削除で会社名・役職名も削除対象
- 体制図に会社名・役職名・部署名・役割を表示
- UIをBootstrap 5化

### 注意

既存の `taisei.db` を流用すると、Memberテーブルに `company_name` / `position_name` カラムが無いためエラーになる場合があります。
開発中は一度 `backend/taisei.db` を削除してから起動してください。

## 変更内容(v0.5)

- 「部署登録機能」を「会社名・部署名登録機能」に変更
- 会社名と部署名をセットで管理
- メンバー登録時は、会社名・部署名セットを選択
- メンバーには会社名を直接持たせず、選択された会社・部署マスタから参照
- 体制図、アサイン一覧、人員提案に会社名・部署名・役職名を表示
- UIはBootstrap 5化

### 注意

v4以前の `taisei.db` とはテーブル定義が変わっています。
開発中は `backend/taisei.db` を削除してから起動してください。

## 変更内容(v0.5.1)

- 会社名・部署名マスタをID順で表示するように変更
