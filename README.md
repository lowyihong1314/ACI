# ACI 项目快速导航

这个 README 的目标不是覆盖所有细节，而是帮助下次回来时在 3 到 5 分钟内重新理解这个项目现在到底长什么样、入口在哪里、哪些文档还可信。

## 1. 项目是什么

ACI 目前是一个前后端同仓的生产管理系统，核心是：

- JWT 登录与个人资料维护
- Plant / Machine / Product 主数据维护
- Daily Product Output 录入
- Daily Machine Plan 录入
- Dashboard / Monthly Summary / 7-Day Trend 报表查看

技术栈：

- 前端：Vite + React 19 + Recharts + Font Awesome
- 后端：Flask + SQLAlchemy + JWT + Alembic
- 数据库：运行时由 `backend/.env` 里的 `DATABASE_URL` 决定，当前目标是 MariaDB

## 2. 当前真实架构

### 前端

- 开发入口：`frontend/src/App.jsx`
- 开发服务器：Vite
- 开发时 `/api/*` 代理到 `http://127.0.0.1:5011`
- 构建输出目录：`backend/static/dist`

也就是说：

- 本地开发时，前端和后端分开跑
- 构建后，Flask 会直接托管前端静态文件

### 后端

- 开发入口：`backend/run.py`
- 生产入口：`backend/gunicorn_run.py`
- App Factory：`backend/app_factory.py`
- 开发端口：`5011`
- 生产端口：`5012`

`backend/app_factory.py` 负责：

- 加载 `.env`
- 初始化 CORS / SQLAlchemy / JWT
- 注册认证与生产模块蓝图
- 自动补默认管理员
- 自动补基础 plant / machine 种子数据
- 在生产构建后直接提供前端首页和静态资源

## 3. 先看哪些文件

如果下次只想快速找主脉络，优先看这几个：

1. `backend/app_factory.py`
2. `backend/services/production_service.py`
3. `backend/function/production_master.py`
4. `backend/function/production_daily.py`
5. `backend/function/production_reports.py`
6. `frontend/src/App.jsx`
7. `frontend/src/api/production.js`
8. `frontend/src/pages/dashboard/DashboardPage.jsx`
9. `frontend/src/pages/production/*`

这几处基本覆盖了当前 80% 以上的真实业务路径。

## 4. 当前功能地图

### 认证

后端文件：

- `backend/function/auth/login.py`
- `backend/function/auth/current_user.py`
- `backend/function/auth/profile.py`
- `backend/function/common/decorators.py`

接口：

- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/auth/profile`
- `PATCH /api/auth/profile`

特点：

- 登录后前端把 token 存在 `localStorage`
- 鉴权是 Bearer JWT
- `login_required` 装饰器统一校验当前用户

### 主数据

主数据接口在 `backend/function/production_master.py`，实际逻辑在 `backend/services/production_service.py`。

当前活跃模块：

- Plant
- Machine
- Manage Machine
- Product

对应前端页面：

- `frontend/src/pages/production/PlantManagementPage.jsx`
- `frontend/src/pages/production/ManageMachinePage.jsx`
- `frontend/src/pages/production/MasterDataPage.jsx`

### 日常录入

当前主要是两块：

- Daily Product Output
- Daily Machine Plan

后端：

- `backend/function/production_daily.py`

前端：

- `frontend/src/pages/production/DailyProductionPage.jsx`
- `frontend/src/pages/production/DailyBreakdownPage.jsx`

注意：

- `DailyBreakdownPage.jsx` 这个名字是历史遗留，页面现在实际做的是 `Daily Machine Plan`
- breakdown 相关旧接口已经不再可用

### 报表

后端：

- `backend/function/production_reports.py`
- `backend/services/production_service.py`

前端：

- `frontend/src/pages/dashboard/DashboardPage.jsx`
- `frontend/src/pages/production/MonthlySummaryPage.jsx`
- `frontend/src/pages/production/DailyTrendPage.jsx`

当前报表主要依赖：

- `monthly_machine_summary`
- `monthly_efficiency_summary`
- `daily_machine_plan`
- `daily_product_tonnage`

其中一个很重要的现实是：

- 日录入页面能正常维护 `daily_product_tonnage` 和 `daily_machine_plan`
- 但月度/YTD 报表仍然会读取月汇总表
- 如果月汇总表没有被导入或维护，Dashboard 和 Monthly Summary 可能数据不完整

## 5. 后端代码组织

### `backend/models/`

当前真正常用的核心模型：

- `user.py`
- `plant.py`
- `machine.py`
- `product.py`
- `daily_product_tonnage.py`
- `daily_machine_plan.py`
- `monthly_machine_summary.py`
- `monthly_efficiency_summary.py`

### `backend/services/production_service.py`

这是生产模块最值得优先阅读的文件，里面集中放了：

- 参数校验
- Plant / Machine / Product CRUD
- Daily Product Output CRUD
- Daily Machine Plan CRUD
- 月汇总 / 厂别汇总 / YTD / 7-Day Trend 计算

### `backend/function/`

这里更像接口层：

- `auth/` 处理认证
- `production_master.py` 处理主数据接口
- `production_daily.py` 处理日录入接口
- `production_reports.py` 处理报表接口

## 6. 前端代码组织

当前前端的真实主路径比目录结构更“扁平”：

- `frontend/src/App.jsx`
  负责登录态恢复、顶部导航、tab 切换、Profile 表单
- `frontend/src/api/production.js`
  是当前实际在用的 API 封装
- `frontend/src/pages/dashboard/`
  Dashboard 报表
- `frontend/src/pages/production/`
  主数据、日录入、月汇总、趋势图页面

一个很重要的现状：

- 现在不是基于 router/store 的正式架构
- 真实页面切换仍然主要由 `App.jsx` 内部 state 控制

## 7. 当前已经废弃或半废弃的部分

这些内容下次看代码时容易误判，单独记一下。

### 旧接口已返回 `410`

以下方向已经被后端明确标记为 legacy：

- breakdown reasons
- daily breakdowns
- annual targets
- breakdown analysis
- `/api/raw-data/summary`
- `/api/raw-data/import`

也就是说，虽然仓库里还能看到一些旧模型、旧文档或旧命名，但当前接口层已经不再把它们作为主流程。

### Excel 导入脚本还在，但不是当前前端流程

历史导入脚本还在：

- `backend/scripts/import_raw_excel_data.py`

它会从项目根目录的 Excel 文件导入：

- daily total tonnage
- total monthly tonnage
- plan

它仍然会填充：

- `product`
- `daily_product_tonnage`
- `monthly_product_tonnage`
- `daily_machine_plan`
- `monthly_machine_summary`
- `monthly_efficiency_summary`

但要注意：

- 这条导入链目前不是前端正在使用的日常操作入口
- 前端/接口层的 raw-data import 已被关闭
- `docs/daily_production_module.md` 带有历史背景，不能完全当成当前行为说明

## 8. 哪些文件现在基本是空壳

这些文件/目录存在，但目前不是系统真实主路径：

- `frontend/src/router/index.jsx`
- `frontend/src/router/routeMap.js`
- `frontend/src/api/auth.js`
- `frontend/src/api/request.js`
- `frontend/src/api/user.js`
- `frontend/src/api/report.js`
- `frontend/src/api/role.js`
- `frontend/src/store/*`
- `frontend/src/pages/system/*`
- `frontend/src/pages/auth/*`
- `frontend/src/pages/dashboard/Dashboard.jsx`
- `scripts/init_backend.sh`
- `scripts/build_frontend.sh`
- `docs/api.md`
- `docs/db_design.md`
- `docs/excel_mapping.md`

下次如果看到这些，不要先假设它们是现行实现。

## 9. 数据与环境注意点

### 环境变量

后端配置来自 `backend/.env`，至少要关注这些：

- `SECRET_KEY`
- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `DEFAULT_ADMIN_PASSWORD`

可选项：

- `DEFAULT_ADMIN_USERNAME`，默认是 `admin`
- `JWT_ACCESS_TOKEN_EXPIRES`
- `CORS_ORIGINS`

### 默认管理员

应用启动时会自动补默认管理员。

规则是：

- 用户名默认 `admin`
- 密码实际来自 `DEFAULT_ADMIN_PASSWORD`

仓库里现有 `backend/README.md` 写的是 `admin / admin123`，可以把它视为当前环境的约定值，但真正的权威还是 `.env`。

### 不要把仓库里的本地产物当成权威

仓库中目前还能看到这些本地痕迹：

- `backend/app.db`
- `backend/venv`

但运行时真正使用的仍然是：

- `.env` 指定的数据库
- 当前机器上的实际 Python/Node 依赖环境

## 10. 本地开发最短路径

### 后端

```bash
cd /srv/flaskapp/ACI/backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python run.py
```

### 前端

```bash
cd /srv/flaskapp/ACI/frontend
npm install
npm run dev
```

### 前端构建到后端

```bash
cd /srv/flaskapp/ACI/frontend
npm run build
```

构建后由 Flask 直接提供：

- `GET /`
- `GET /assets/*`

### 生产运行

```bash
cd /srv/flaskapp/ACI/backend
source .venv/bin/activate
gunicorn -w 2 -b 0.0.0.0:5012 gunicorn_run:app
```

## 11. 下次排查时怎么切入

如果下次回来要改东西，建议按问题类型切：

### 登录/权限问题

先看：

- `backend/function/auth/*`
- `backend/function/common/decorators.py`
- `frontend/src/App.jsx`

### 主数据 CRUD 问题

先看：

- `frontend/src/pages/production/PlantManagementPage.jsx`
- `frontend/src/pages/production/ManageMachinePage.jsx`
- `frontend/src/pages/production/MasterDataPage.jsx`
- `backend/function/production_master.py`
- `backend/services/production_service.py`

### 日录入问题

先看：

- `frontend/src/pages/production/DailyProductionPage.jsx`
- `frontend/src/pages/production/DailyBreakdownPage.jsx`
- `backend/function/production_daily.py`
- `backend/services/production_service.py`

### Dashboard / 月报数据不对

先看：

- `frontend/src/pages/dashboard/DashboardPage.jsx`
- `frontend/src/pages/production/MonthlySummaryPage.jsx`
- `frontend/src/pages/production/DailyTrendPage.jsx`
- `backend/function/production_reports.py`
- `backend/services/production_service.py`
- 月汇总相关表是否有数据

## 12. 一句话总结

这个项目现在的真实状态可以概括成一句话：

这是一个已经完成登录、主数据、日录入和基础报表的 Flask + React 系统，但仓库里同时保留着一套历史 Excel 导入流和一批未接线的脚手架文件，所以下次回来时要优先相信 `App.jsx + app_factory.py + production_service.py`，不要先被空文件和旧文档带偏。
