# 价签清晰度检测系统 — 部署说明

## 项目结构
```
price-tag-system/
├── public/
│   └── index.html          ← 前端页面(界面+本地检测算法)
├── api/
│   └── check-occlusion.js  ← 后端函数: 调用AI判断娃娃间是否遮挡眼睛
├── vercel.json              ← Vercel 部署配置
└── package.json
```

## 功能说明
系统对每张上传图片做三项检测：

1. **价签清晰度**（纯本地，浏览器内完成）
   裁剪图片左下角 20% 宽 × 18% 高区域，用频域(FFT)分析计算高频纹理能量占比，
   默认阈值 0.0010（低于此值判定为模糊）。界面上有滑块可实时调整。

2. **价签位置检测**（纯本地，浏览器内完成）
   在同一裁剪区域内，识别"高亮度+低饱和度"的白色像素，找最大连通色块，
   计算其占裁剪区域面积比例。默认阈值 1%，低于此值判定"未检测到价签框"
   （位置有误），优先级高于清晰度判断。

3. **娃娃遮挡检测**（调用后端 /api/check-occlusion，使用 AI 视觉模型）
   把整张图发给 Claude 视觉模型，判断图中是否存在任意两个娃娃/玩偶
   互相遮挡了对方眼睛的情况。只要有一对遮挡，整张图标记为"娃娃遮挡"，
   优先级高于以上两项判断。

### 综合判定优先级
娃娃遮挡 > 价签位置有误 > 价签模糊 > 清晰

## 部署步骤 (Vercel)

### 第一步：获取 Anthropic API Key
1. 访问 https://console.anthropic.com 注册账号
2. 左侧菜单 "API Keys" → 创建新 Key，复制保存（格式 sk-ant-xxxx，只显示一次）
3. 在 "Billing" 页面充值（最低约 $5）

### 第二步：注册并安装 Vercel
1. 访问 https://vercel.com 用 GitHub/邮箱注册
2. 把本项目（price-tag-system 文件夹全部内容）推送到一个新建的 GitHub 仓库

### 第三步：导入项目到 Vercel
1. Vercel 控制台 "Add New" → "Project"
2. 选择刚才的 GitHub 仓库导入
3. Framework Preset 选择 "Other"
4. 在 "Environment Variables" 添加：
   - Key: ANTHROPIC_API_KEY
   - Value: 你的 sk-ant-xxxx
5. 点击 "Deploy"

### 第四步：访问
部署完成后会得到 https://your-project-name.vercel.app 形式的公开 URL，
直接打开即可使用。

## 关于费用
- Vercel 免费额度：每月 100GB 流量 + 100 万次函数调用，个人/小团队使用够用
- Anthropic API：按调用量计费。每张图片的遮挡判断消耗略高于价签判断
  （因为发送的是整张图而非裁剪小图），但单次成本仍是几分钱级别

## 后续可调整项
- public/index.html 中 CROP_W_RATIO / CROP_H_RATIO：左下角裁剪区域比例
- MIN_BLOB_AREA_RATIO：价签白色色块判定阈值（当前 1%）
- threshold：清晰度判定阈值（界面滑块可调）
- api/check-occlusion.js 中的 prompt：可调整 AI 判断遮挡的具体标准描述
  （比如只关注相邻娃娃、忽略远距离娃娃，可以在 prompt 里补充这层规则）
