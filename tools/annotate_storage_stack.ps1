param(
    [Parameter(Mandatory = $true)][string]$Source,
    [Parameter(Mandatory = $true)][string]$Output
)

$ErrorActionPreference = 'Stop'
$svgNamespace = 'http://www.w3.org/2000/svg'

function Add-SvgElement {
    param(
        [System.Xml.XmlNode]$Parent,
        [string]$Name,
        [hashtable]$Attributes,
        [string]$Value = ''
    )
    $element = $Parent.OwnerDocument.CreateElement($Name, $svgNamespace)
    foreach ($key in $Attributes.Keys) {
        $element.SetAttribute($key, [string]$Attributes[$key])
    }
    if ($Value) {
        $element.InnerText = $Value
    }
    [void]$Parent.AppendChild($element)
    return $element
}

function Add-DrawioCell {
    param(
        [System.Xml.XmlNode]$Root,
        [string]$Id,
        [string]$Value,
        [string]$Style,
        [int]$X,
        [int]$Y,
        [int]$Width,
        [int]$Height
    )
    $cell = $Root.OwnerDocument.CreateElement('mxCell')
    $cell.SetAttribute('id', $Id)
    $cell.SetAttribute('value', $Value)
    $cell.SetAttribute('style', $Style)
    $cell.SetAttribute('vertex', '1')
    $cell.SetAttribute('parent', '1')
    $geometry = $Root.OwnerDocument.CreateElement('mxGeometry')
    foreach ($entry in @{ x = $X; y = $Y; width = $Width; height = $Height }.GetEnumerator()) {
        $geometry.SetAttribute($entry.Key, [string]$entry.Value)
    }
    $geometry.SetAttribute('as', 'geometry')
    [void]$cell.AppendChild($geometry)
    [void]$Root.AppendChild($cell)
}

$svg = [System.Xml.XmlDocument]::new()
$svg.XmlResolver = $null
$svg.Load((Resolve-Path -LiteralPath $Source).Path)
$diagram = $svg.DocumentElement
if ($diagram.LocalName -ne 'svg' -or -not $diagram.HasAttribute('content')) {
    throw 'Expected a draw.io-exported SVG with embedded mxfile content.'
}

$drawio = [System.Xml.XmlDocument]::new()
$drawio.XmlResolver = $null
$drawio.LoadXml($diagram.GetAttribute('content'))
$model = $drawio.SelectSingleNode('/mxfile/diagram/mxGraphModel')
$root = $model.SelectSingleNode('root')
if ($null -eq $root) {
    throw 'The embedded draw.io graph has no root.'
}

$model.SetAttribute('pageWidth', '1580')
$diagram.SetAttribute('width', '1580px')
$diagram.SetAttribute('viewBox', '-0.5 -0.5 1580 1644')

$notes = @(
    @{
        Id = '01'; Y = 112; Title = 'LIO / nvmet：结构分支'; Source = '/proc/modules 仅能提示模块加载';
        Lines = @('无通用的 target / LUN / namespace 性能计数', '后端磁盘或网口计数不能归因到 target');
        Pins = @(@(280, 145), @(1126, 145)); State = 'boundary'
    },
    @{
        Id = '02'; Y = 330; Title = 'VFS / Filesystem：结构元数据'; Source = '/proc/self/mountinfo · /proc/filesystems';
        Lines = @('挂载实例 / 已注册文件系统类型', '可读取，尚未接入；无逐挂载点吞吐');
        Pins = ,@(914, 145); State = 'candidate'
    },
    @{
        Id = '03'; Y = 548; Title = 'Page cache：系统级存量'; Source = '/proc/meminfo · /proc/vmstat';
        Lines = @('Cached / Dirty / Writeback；全系统汇总', 'page-in / page-out 也是全系统计数');
        Pins = ,@(1045, 245); State = 'collected'
    },
    @{
        Id = '04'; Y = 766; Title = '块设备 / 分区：直接统计'; Source = '/proc/diskstats';
        Lines = @('按设备：读写次数、字节、耗时、in_flight', '仅绑定同名设备；不贴到 blk-mq 队列');
        Pins = ,@(1124, 985); State = 'collected'
    },
    @{
        Id = '05'; Y = 984; Title = 'I/O 等待：旁侧汇总'; Source = '/proc/pressure/io · /proc/stat';
        Lines = @('some/full 压力、iowait、blocked', '无法归因到图中的某条路径或设备');
        Pins = @(); State = 'collected'
    },
    @{
        Id = '06'; Y = 1202; Title = '内部层：暂无直接观测'; Source = 'blk-mq · I/O scheduler · drivers';
        Lines = @('procfs 无逐队列深度、调度器耗时', '也不能据设备名称推断映射关系');
        Pins = ,@(954, 770); State = 'boundary'
    }
)

$panel = Add-SvgElement $diagram 'g' @{ id = 'procface-observability-overlay'; 'font-family' = 'Arial, Microsoft YaHei, sans-serif' }
Add-SvgElement $panel 'rect' @{ x = 1158; y = 0; width = 422; height = 1644; fill = '#f5f7f8' } | Out-Null
Add-SvgElement $panel 'line' @{ x1 = 1158; y1 = 0; x2 = 1158; y2 = 1644; stroke = '#8b98a6'; 'stroke-width' = 1 } | Out-Null
Add-SvgElement $panel 'text' @{ x = 1182; y = 44; fill = '#23313f'; 'font-size' = 22; 'font-weight' = 700 } 'ProcFace 观测覆盖' | Out-Null
Add-SvgElement $panel 'text' @{ x = 1182; y = 70; fill = '#526475'; 'font-size' = 12 } '原存储结构与数据流保留；编号只说明可观测边界' | Out-Null

Add-DrawioCell $root 'procface-panel-background' '' 'rounded=0;whiteSpace=wrap;html=1;fillColor=#f5f7f8;strokeColor=#8b98a6;' 1158 0 422 1644
Add-DrawioCell $root 'procface-panel-title' 'ProcFace 观测覆盖' 'text;html=1;align=left;verticalAlign=middle;whiteSpace=wrap;fontSize=22;fontStyle=1;fontColor=#23313f;' 1182 20 360 40

foreach ($note in $notes) {
    $color = switch ($note.State) {
        'collected' { '#1b775f' }
        'candidate' { '#9c6821' }
        default { '#667687' }
    }
    $label = switch ($note.State) {
        'collected' { '已采集 / 系统级或设备级' }
        'candidate' { '可读取 / 尚未接入' }
        default { '结构 / 不绑定性能值' }
    }
    $y = [int]$note.Y
    Add-SvgElement $panel 'rect' @{ x = 1176; y = $y; width = 384; height = 184; rx = 5; fill = '#ffffff'; stroke = '#c6d0d8'; 'stroke-width' = 1 } | Out-Null
    Add-SvgElement $panel 'rect' @{ x = 1176; y = $y; width = 5; height = 184; fill = $color } | Out-Null
    Add-SvgElement $panel 'circle' @{ cx = 1206; cy = ($y + 29); r = 17; fill = $color } | Out-Null
    Add-SvgElement $panel 'text' @{ x = 1206; y = ($y + 34); fill = '#ffffff'; 'font-size' = 13; 'font-weight' = 700; 'text-anchor' = 'middle' } $note.Id | Out-Null
    Add-SvgElement $panel 'text' @{ x = 1234; y = ($y + 34); fill = '#23313f'; 'font-size' = 15; 'font-weight' = 700 } $note.Title | Out-Null
    Add-SvgElement $panel 'text' @{ x = 1196; y = ($y + 69); fill = $color; 'font-size' = 12; 'font-weight' = 700 } $label | Out-Null
    Add-SvgElement $panel 'text' @{ x = 1196; y = ($y + 100); fill = '#23313f'; 'font-size' = 12; 'font-family' = 'Consolas, Microsoft YaHei, monospace' } $note.Source | Out-Null
    Add-SvgElement $panel 'text' @{ x = 1196; y = ($y + 130); fill = '#526475'; 'font-size' = 12 } $note.Lines[0] | Out-Null
    Add-SvgElement $panel 'text' @{ x = 1196; y = ($y + 153); fill = '#526475'; 'font-size' = 12 } $note.Lines[1] | Out-Null

    $value = @($note.Id + '  ' + $note.Title, $label, $note.Source, $note.Lines[0], $note.Lines[1]) -join '<br/>'
    Add-DrawioCell $root ('procface-note-' + $note.Id) $value ('rounded=1;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacing=12;fontSize=12;fillColor=#ffffff;strokeColor=' + $color + ';fontColor=#23313f;') 1176 $y 384 184

    $pinNumber = 0
    foreach ($pin in $note.Pins) {
        if ($pin.Count -ne 2) {
            throw "Invalid pin coordinates for note $($note.Id)."
        }
        $pinNumber++
        $x = [int]$pin[0]
        $pinY = [int]$pin[1]
        Add-SvgElement $panel 'circle' @{ cx = $x; cy = $pinY; r = 13; fill = '#ffffff'; stroke = $color; 'stroke-width' = 2 } | Out-Null
        Add-SvgElement $panel 'text' @{ x = $x; y = ($pinY + 4); fill = $color; 'font-size' = 10; 'font-weight' = 700; 'text-anchor' = 'middle' } $note.Id | Out-Null
        Add-DrawioCell $root ('procface-pin-' + $note.Id + '-' + $pinNumber) $note.Id ('ellipse;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=' + $color + ';fontColor=' + $color + ';fontSize=10;fontStyle=1;') ($x - 13) ($pinY - 13) 26 26
    }
}

Add-SvgElement $panel 'text' @{ x = 1182; y = 1432; fill = '#526475'; 'font-size' = 12 } '状态依设备与内核可读字段而变；非运行时拓扑发现。' | Out-Null
Add-SvgElement $panel 'text' @{ x = 1182; y = 1456; fill = '#526475'; 'font-size' = 12 } '此审核稿不含单进程指标。' | Out-Null
Add-SvgElement $panel 'line' @{ x1 = 1182; y1 = 1490; x2 = 1550; y2 = 1490; stroke = '#c6d0d8' } | Out-Null
Add-SvgElement $panel 'text' @{ x = 1182; y = 1520; fill = '#23313f'; 'font-size' = 12; 'font-weight' = 700 } '原图：Werner Fischer / Thomas-Krenn Wiki' | Out-Null
Add-SvgElement $panel 'text' @{ x = 1182; y = 1545; fill = '#526475'; 'font-size' = 12 } 'Linux Storage Stack Diagram v6.9' | Out-Null
Add-SvgElement $panel 'text' @{ x = 1182; y = 1570; fill = '#526475'; 'font-size' = 12 } '改编：ProcFace procfs 观测标注' | Out-Null
Add-SvgElement $panel 'text' @{ x = 1182; y = 1595; fill = '#526475'; 'font-size' = 12 } '本改编 SVG：CC BY-SA 4.0' | Out-Null
$sourceLink = Add-SvgElement $panel 'a' @{ href = 'https://www.thomas-krenn.com/en/wiki/Linux_Storage_Stack_Diagram' }
Add-SvgElement $sourceLink 'text' @{ x = 1182; y = 1620; fill = '#215d8e'; 'font-size' = 10; 'text-decoration' = 'underline' } 'thomas-krenn.com/en/wiki/Linux_Storage_Stack_Diagram' | Out-Null
Add-DrawioCell $root 'procface-credit' '原图：Werner Fischer / Thomas-Krenn Wiki<br/>Linux Storage Stack Diagram v6.9<br/>改编：ProcFace procfs 观测标注<br/>本改编 SVG：CC BY-SA 4.0<br/>https://www.thomas-krenn.com/en/wiki/Linux_Storage_Stack_Diagram' 'text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;fontSize=12;fontColor=#526475;' 1182 1500 368 132

# SVG overlays are rendered separately from the embedded draw.io graph; retain the
# same notes as graph cells so later draw.io edits do not silently discard them.
$diagram.SetAttribute('content', $drawio.OuterXml)
$svg.Save($Output)
