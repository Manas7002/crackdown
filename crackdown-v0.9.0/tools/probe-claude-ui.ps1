param(
  [string]$ProcessName = "claude"
)

# Feasibility probe: lists every button UI Automation can see in the Claude window.
# Run once while Claude is IDLE and once while it is GENERATING, then compare.

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

$windowElement = $null
$processes = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue
foreach ($proc in $processes) {
  if ($proc.MainWindowHandle -ne 0 -and $null -eq $windowElement) {
    $windowElement = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
  }
}

if ($null -eq $windowElement) {
  Write-Output "No visible window found for process '$ProcessName'. Is Claude open, and is the process name right?"
  exit 1
}

$buttonCondition = New-Object System.Windows.Automation.PropertyCondition(
  [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
  [System.Windows.Automation.ControlType]::Button)

$timer = [System.Diagnostics.Stopwatch]::StartNew()
$buttons = $windowElement.FindAll([System.Windows.Automation.TreeScope]::Descendants, $buttonCondition)
$timer.Stop()

foreach ($button in $buttons) {
  Write-Output ("Button: '" + $button.Current.Name + "'  AutomationId='" + $button.Current.AutomationId + "'")
}
Write-Output ("Total buttons: " + $buttons.Count)
Write-Output ("Scan time (ms): " + $timer.ElapsedMilliseconds)
