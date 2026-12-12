param(
  [string]$ProcessName = "claude",
  [string]$StopPattern = "stop|stopp|anhalten",
  [int]$IntervalMs = 1000
)

# Prints one line whenever the Claude desktop app state changes:
#   busy        a button whose name matches $StopPattern exists
#   idle        buttons exist but none match
#   no-window   Claude has no visible main window
#   no-ui-tree  window found but UI Automation exposes no buttons
#   error       something threw

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes

# Be a polite background process.
try {
  (Get-Process -Id $PID).PriorityClass = 'BelowNormal'
} catch {
}

function Get-ClaudeWindowElement {
  $processes = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue
  foreach ($proc in $processes) {
    if ($proc.MainWindowHandle -ne 0) {
      return [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
    }
  }
  return $null
}

function Get-State {
  $windowElement = Get-ClaudeWindowElement
  if ($null -eq $windowElement) {
    return "no-window"
  }
  $buttonCondition = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
    [System.Windows.Automation.ControlType]::Button)
  $buttons = $windowElement.FindAll([System.Windows.Automation.TreeScope]::Descendants, $buttonCondition)
  if ($buttons.Count -eq 0) {
    return "no-ui-tree"
  }
  foreach ($button in $buttons) {
    if ($button.Current.Name -match $StopPattern) {
      return "busy"
    }
  }
  return "idle"
}

$lastState = ""
while ($true) {
  $scanTimer = [System.Diagnostics.Stopwatch]::StartNew()
  $state = "error"
  try {
    $state = Get-State
  } catch {
    $state = "error"
  }
  $scanTimer.Stop()
  if ($state -ne $lastState) {
    [Console]::Out.WriteLine($state)
    [Console]::Out.Flush()
    $lastState = $state
  }
  # If a scan is slow (very long chat), wait longer so the watcher never hogs the CPU.
  $sleepMs = $IntervalMs
  $doubleScanMs = $scanTimer.ElapsedMilliseconds * 2
  if ($doubleScanMs -gt $sleepMs) {
    $sleepMs = $doubleScanMs
  }
  Start-Sleep -Milliseconds $sleepMs
}
