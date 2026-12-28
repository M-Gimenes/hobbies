# Roda testes/index.html no Edge headless e imprime o resultado.
# Uso: powershell -File testes/rodar.ps1
param([int]$Porta = 8123)

$raiz = Split-Path $PSScriptRoot -Parent
$py = (& py -3 -c "import sys; print(sys.executable)").Trim()
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

$saida = Join-Path ([System.IO.Path]::GetTempPath()) "hobbies-testes-dom.html"
$srv = Start-Process $py -ArgumentList "-m", "http.server", "$Porta", "--bind", "127.0.0.1", "-d", "`"$raiz`"" -PassThru -WindowStyle Hidden
try {
  Start-Sleep -Milliseconds 1000
  # O Edge é um app GUI: a saída do --dump-dom só é capturada redirecionando pra arquivo.
  Start-Process $edge -ArgumentList "--headless=new", "--disable-gpu", "--virtual-time-budget=8000", "--dump-dom", "http://127.0.0.1:$Porta/testes/?t=$(Get-Random)" `
    -RedirectStandardOutput $saida -RedirectStandardError "$saida.err" -Wait -WindowStyle Hidden
  $dom = Get-Content $saida -Raw -Encoding UTF8
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}

$m = [regex]::Match($dom, '<pre id="resultado">([\s\S]*?)</pre>')
$texto = if ($m.Success) { [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value) } else { "(sem resultado na pagina)" }
Write-Output $texto

$resumo = [regex]::Match($texto, 'RESUMO: (\d+) passaram, (\d+) falharam')
if (-not $resumo.Success -or [int]$resumo.Groups[2].Value -ne 0) { exit 1 }
exit 0
