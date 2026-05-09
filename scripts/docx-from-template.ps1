param([string]$TemplatePath,[string]$ContentPath,[string]$OutputPath)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
function E([string]$t){if($null -eq $t){return ''};$x=[System.Security.SecurityElement]::Escape($t);if($x.StartsWith(' ') -or $x.EndsWith(' ') -or $x.Contains('  ')){return "<w:t xml:space=`"preserve`">$x</w:t>"};"<w:t>$x</w:t>"}
function P([string]$t,[string]$s='',[string]$j='',[int]$pb=0){$pp=@();if($s){$pp+="<w:pStyle w:val=`"$s`"/>"};if($j){$pp+="<w:jc w:val=`"$j`"/>"};if($pb){$pp+='<w:pageBreakBefore w:val="1"/>'};$pp+='<w:spacing w:line="360" w:lineRule="auto"/>';if($j){$pp+='<w:ind w:firstLine="0"/>'};$ppr="<w:pPr>$($pp -join '')</w:pPr>";"<w:p>$ppr<w:r>$(E $t)</w:r></w:p>"}
$lines=Get-Content -LiteralPath $ContentPath -Encoding UTF8
$paras=New-Object System.Collections.Generic.List[string]
foreach($line in $lines){
 if($line -eq '[[PAGEBREAK]]'){continue}
 if($line.StartsWith('# ')){$paras.Add((P $line.Substring(2) '1' '' 1));continue}
 if($line.StartsWith('## ')){$paras.Add((P $line.Substring(3) '2'));continue}
 if($line.StartsWith('@@CENTER@@')){$paras.Add((P $line.Substring(10) '' 'center'));continue}
 if($line.StartsWith('@@RIGHT@@')){$paras.Add((P $line.Substring(9) '' 'right'));continue}
 if($line -eq ''){$paras.Add((P ' '));continue}
 $paras.Add((P $line))
}
$body=$paras -join ''
$xml = "<?xml version=`"1.0`" encoding=`"UTF-8`" standalone=`"yes`"?><w:document xmlns:mc=`"http://schemas.openxmlformats.org/markup-compatibility/2006`" xmlns:o=`"urn:schemas-microsoft-com:office:office`" xmlns:r=`"http://schemas.openxmlformats.org/officeDocument/2006/relationships`" xmlns:m=`"http://schemas.openxmlformats.org/officeDocument/2006/math`" xmlns:v=`"urn:schemas-microsoft-com:vml`" xmlns:wp=`"http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing`" xmlns:w10=`"urn:schemas-microsoft-com:office:word`" xmlns:w=`"http://schemas.openxmlformats.org/wordprocessingml/2006/main`" xmlns:wne=`"http://schemas.microsoft.com/office/word/2006/wordml`" xmlns:w14=`"http://schemas.microsoft.com/office/word/2010/wordml`" xmlns:w15=`"http://schemas.microsoft.com/office/word/2012/wordml`" xmlns:w16=`"http://schemas.microsoft.com/office/word/2018/wordml`" xmlns:w16cex=`"http://schemas.microsoft.com/office/word/2018/wordml/cex`" xmlns:w16cid=`"http://schemas.microsoft.com/office/word/2016/wordml/cid`" mc:Ignorable=`"w14 w15 w16 w16cex w16cid`"><w:body>$body<w:sectPr><w:pgSz w:w=`"11906`" w:h=`"16838`"/><w:pgMar w:top=`"1134`" w:right=`"850`" w:bottom=`"1134`" w:left=`"1701`" w:header=`"708`" w:footer=`"708`" w:gutter=`"0`"/><w:cols w:space=`"708`"/><w:docGrid w:linePitch=`"360`"/></w:sectPr></w:body></w:document>"
Copy-Item -LiteralPath $TemplatePath -Destination $OutputPath -Force
$zip=[System.IO.Compression.ZipFile]::Open($OutputPath,[System.IO.Compression.ZipArchiveMode]::Update)
try{$e=$zip.GetEntry('word/document.xml');$e.Delete();$n=$zip.CreateEntry('word/document.xml');$sw=New-Object System.IO.StreamWriter($n.Open(),[System.Text.UTF8Encoding]::new($false));$sw.Write($xml);$sw.Dispose()}finally{$zip.Dispose()}
Write-Output $OutputPath


