# generate-rss.ps1
# 一次性脚本:从 data.js 抄出文章元数据 → 生成 rss.xml
# 重新生成只需: .\generate-rss.ps1

$ErrorActionPreference = 'Stop'
$base = 'https://mri-station.example'
$buildDate = 'Mon, 04 Jun 2026 00:00:00 +0800'

# 30 篇文章 (id, date, title, category, excerpt) - 与 data.js 保持一致
$items = @(
  [pscustomobject]@{ Id=1;  Date='2024-04-12'; Title='MRI 磁共振成像:原理概述'; Cat='基础原理'; Excerpt='从氢原子核在外加磁场中的共振现象,到梯度编码与傅里叶重建,系统性梳理 MRI 成像的物理基础。' },
  [pscustomobject]@{ Id=2;  Date='2024-05-03'; Title='核磁共振物理基础:从氢原子到图像'; Cat='基础原理'; Excerpt='自旋、磁化矢量、拉莫尔频率、弛豫过程——一次搞懂 MRI 背后的量子力学与宏观磁化行为。' },
  [pscustomobject]@{ Id=3;  Date='2024-05-21'; Title='T1 与 T2 加权成像的差异'; Cat='基础原理'; Excerpt='TR、TE、翻转角如何决定图像对比度?临床阅片必须吃透的加权序列核心概念。' },
  [pscustomobject]@{ Id=4;  Date='2024-06-09'; Title='梯度磁场与空间编码'; Cat='基础原理'; Excerpt='频率编码、相位编码、层面选择——三大梯度如何一步步把磁化矢量变成像素矩阵。' },
  [pscustomobject]@{ Id=5;  Date='2024-06-27'; Title='射频脉冲与信号激发'; Cat='基础原理'; Excerpt='从硬脉冲到选择性脉冲,从小角度到大翻转角——RF 在 MRI 中到底做了什么?' },
  [pscustomobject]@{ Id=6;  Date='2024-07-18'; Title='傅里叶变换在 MRI 中的应用'; Cat='基础原理'; Excerpt='k 空间、采样轨迹、欠采样重建——MRI 的数学骨架。理解它,才能真正理解现代成像技术。' },
  [pscustomobject]@{ Id=7;  Date='2024-08-05'; Title='自旋回波序列 (SE) 详解'; Cat='成像序列'; Excerpt='最经典也是最基础的脉冲序列,理解 SE 就理解了 MRI 一半的扫描逻辑。' },
  [pscustomobject]@{ Id=8;  Date='2024-08-23'; Title='梯度回波序列 (GRE) 原理'; Cat='成像序列'; Excerpt='FLASH、SPGR、FFE——同一种思想的不同实现,以及它们各自的临床偏好。' },
  [pscustomobject]@{ Id=9;  Date='2024-09-10'; Title='快速自旋回波 (FSE/TSE) 加速技术'; Cat='成像序列'; Excerpt='回波链长度、ETL、SPACE、3D-TSE——提速的代价是哪些伪影与对比度变化?' },
  [pscustomobject]@{ Id=10; Date='2024-09-28'; Title='回波平面成像 (EPI) 与扩散张量'; Cat='成像序列'; Excerpt='毫秒级单次成像的能力,带来了 DTI、fMRI 等功能性应用,也带来了独有的伪影挑战。' },
  [pscustomobject]@{ Id=11; Date='2024-10-16'; Title='磁共振血管成像 (MRA) 概述'; Cat='成像序列'; Excerpt='TOF、PC、CE-MRA、4D Flow——血管成像的多种实现方式与适用范围。' },
  [pscustomobject]@{ Id=12; Date='2024-11-04'; Title='磁共振波谱 (MRS) 入门'; Cat='成像序列'; Excerpt='从化学位移到代谢物定量,MRS 让我们"看见"组织代谢,而不是仅仅看见结构。' },
  [pscustomobject]@{ Id=13; Date='2024-11-22'; Title='脑部 MRI 常规检查规范'; Cat='临床应用'; Excerpt='从急性卒中到慢性退行性病变,脑部 MRI 协议该如何设计?关键序列的取舍逻辑。' },
  [pscustomobject]@{ Id=14; Date='2024-12-10'; Title='脊柱 MRI:椎间盘与神经根'; Cat='临床应用'; Excerpt='椎间盘突出、神经根受压、Modic 改变——阅片时应该重点关注什么?' },
  [pscustomobject]@{ Id=15; Date='2025-01-08'; Title='心脏 MRI 在心肌病中的应用'; Cat='临床应用'; Excerpt='LGE、T1 mapping、T2 mapping、ECV——心脏 MRI 已成为心肌病诊断与随访的核心工具。' },
  [pscustomobject]@{ Id=16; Date='2025-01-26'; Title='腹部 MRI 肝脏成像要点'; Cat='临床应用'; Excerpt='DWI、动态增强、肝细胞特异期对比剂——肝脏 MRI 的多参数综合判断。' },
  [pscustomobject]@{ Id=17; Date='2025-02-13'; Title='关节 MRI:半月板与韧带'; Cat='临床应用'; Excerpt='半月板分级、ACL/PCL 损伤征象、软骨评估——膝关节 MRI 阅片要点。' },
  [pscustomobject]@{ Id=18; Date='2025-03-03'; Title='乳腺 MRI 筛查与诊断'; Cat='临床应用'; Excerpt='BI-RADS-MRI 解读、动态增强曲线、弥散加权——乳腺 MRI 的标准化与个体化平衡。' },
  [pscustomobject]@{ Id=19; Date='2025-03-21'; Title='MRI 检查禁忌症与安全筛查'; Cat='安全规范'; Excerpt='铁磁性植入物、电子设备、幽闭恐惧——MRI 安全筛查的标准化流程与盲区。' },
  [pscustomobject]@{ Id=20; Date='2025-04-08'; Title='幽闭恐惧症患者的应对策略'; Cat='安全规范'; Excerpt='从心理疏导到药物镇静,从开放式设备到短腔磁体,如何让更多患者顺利完成检查。' },
  [pscustomobject]@{ Id=21; Date='2025-04-26'; Title='钆对比剂不良反应及处理'; Cat='安全规范'; Excerpt='NSF、GBCA 分类、肾功不全患者策略——钆剂使用前必须知道的事。' },
  [pscustomobject]@{ Id=22; Date='2025-05-14'; Title='儿童 MRI 检查的镇静与监护'; Cat='安全规范'; Excerpt='水合氯醛、右美托咪定、家长陪伴——儿童 MRI 不只是"小一号的扫描"。' },
  [pscustomobject]@{ Id=23; Date='2025-06-02'; Title='7T 超高场 MRI 的临床前景'; Cat='前沿技术'; Excerpt='更高信噪比、更精细结构,代价是 SAR、伪影与高昂成本——7T 离临床还有多远?' },
  [pscustomobject]@{ Id=24; Date='2025-06-20'; Title='人工智能辅助 MRI 诊断'; Cat='前沿技术'; Excerpt='从图像重建到病灶检测,从协议优化到报告生成——AI 正在重塑 MRI 流程的每个环节。' },
  [pscustomobject]@{ Id=25; Date='2025-07-08'; Title='实时 MRI 与介入放射学'; Cat='前沿技术'; Excerpt='开放式磁体、极速成像、器械兼容性——iMRI 把诊断磁共振带入治疗现场。' },
  [pscustomobject]@{ Id=26; Date='2025-07-26'; Title='定量 MRI:从图像到数字'; Cat='前沿技术'; Excerpt='T1、T2、PD、ADC、QSM……参数图谱让 MRI 从主观对比走向客观定量。' },
  [pscustomobject]@{ Id=27; Date='2025-08-13'; Title='不典型脑膜瘤 MRI 表现一例'; Cat='案例分析'; Excerpt='囊变、坏死、不典型强化——一例最终病理证实为 WHO II 级的脑膜瘤影像回顾。' },
  [pscustomobject]@{ Id=28; Date='2025-08-31'; Title='前交叉韧带撕裂的 MRI 征象'; Cat='案例分析'; Excerpt='直接征象、间接征象、合并损伤——ACL 撕裂的系统化阅片清单。' },
  [pscustomobject]@{ Id=29; Date='2025-09-18'; Title='多发性硬化的脑部 MRI 演变'; Cat='案例分析'; Excerpt='从首发孤立综合征到确诊 RRMS,一例患者三年间的影像变化与鉴别要点。' },
  [pscustomobject]@{ Id=30; Date='2025-10-06'; Title='肝细胞癌的 MRI 强化模式'; Cat='案例分析'; Excerpt='"快进快出"、廓清模式、肝细胞特异期——LI-RADS 分类下的典型与不典型 HCC。' }
)

function Esc-Xml([string]$s) {
  if ([string]::IsNullOrEmpty($s)) { return '' }
  return $s.Replace('&', '&amp;').Replace('<', '&lt;').Replace('>', '&gt;').Replace('"', '&quot;').Replace("'", '&apos;')
}

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine('<?xml version="1.0" encoding="UTF-8"?>')
[void]$sb.AppendLine('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">')
[void]$sb.AppendLine('  <channel>')
[void]$sb.AppendLine('    <title>MRI 磁共振成像专题站</title>')
[void]$sb.AppendLine('    <link>' + $base + '/</link>')
[void]$sb.AppendLine('    <description>系统性整理磁共振成像的物理原理、扫描序列、临床应用与前沿技术。</description>')
[void]$sb.AppendLine('    <language>zh-CN</language>')
[void]$sb.AppendLine('    <copyright>© 2024-2026 MRI 专题站</copyright>')
[void]$sb.AppendLine('    <lastBuildDate>' + $buildDate + '</lastBuildDate>')
[void]$sb.AppendLine('    <atom:link href="' + $base + '/rss.xml" rel="self" type="application/rss+xml"/>')

foreach ($a in ($items | Sort-Object Id -Descending)) {
  $d = [DateTime]::ParseExact($a.Date, 'yyyy-MM-dd', $null)
  $rfc = $d.ToString('ddd, dd MMM yyyy HH:mm:ss +0800', [System.Globalization.CultureInfo]::InvariantCulture)
  $url = "$base/articles/$($a.Slug).html"
  [void]$sb.AppendLine('    <item>')
  [void]$sb.AppendLine('      <title>' + (Esc-Xml $a.Title) + '</title>')
  [void]$sb.AppendLine('      <link>' + $url + '</link>')
  [void]$sb.AppendLine('      <guid isPermaLink="true">' + $url + '</guid>')
  [void]$sb.AppendLine('      <pubDate>' + $rfc + '</pubDate>')
  [void]$sb.AppendLine('      <category>' + (Esc-Xml $a.Cat) + '</category>')
  [void]$sb.AppendLine('      <description>' + (Esc-Xml $a.Excerpt) + '</description>')
  [void]$sb.AppendLine('    </item>')
}

[void]$sb.AppendLine('  </channel>')
[void]$sb.AppendLine('</rss>')

$utf8 = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText((Join-Path (Get-Location) 'rss.xml'), $sb.ToString(), $utf8)
Write-Host "已生成 rss.xml ( $($items.Count) 条 )" -ForegroundColor Green
