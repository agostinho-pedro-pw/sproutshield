const appDisplayNames: Record<string, string> = {
  // Windows
  msedge: "Microsoft Edge",
  chrome: "Google Chrome",
  firefox: "Mozilla Firefox",
  discord: "Discord",
  slack: "Slack",
  teams: "Microsoft Teams",
  outlook: "Microsoft Outlook",
  explorer: "Windows Explorer",
  searchhost: "Windows Search",
  shellexperiencehost: "Windows Shell",
  startmenuexperiencehost: "Start Menu",
  settingsynchost: "Setting Sync",
  ctfmon: "CTF Loader",
  svchost: "Windows Service Host",
  taskhostw: "Task Host",
  rundll32: "Run DLL",
  dllhost: "COM Surrogate",
  conhost: "Console Host",
  powershell: "PowerShell",
  cmd: "Command Prompt",
  notepad: "Notepad",
  calculator: "Calculator",
  photos: "Photos",
  spotify: "Spotify",
  steam: "Steam",
  epicgameslauncher: "Epic Games Launcher",
  roblox: "Roblox",
  robloxplayerbeta: "Roblox",
  minecraft: "Minecraft",
  fortnite: "Fortnite",
  leagueoflegends: "League of Legends",

  // Android
  "com.android.chrome": "Chrome",
  "com.google.android.youtube": "YouTube",
  "com.google.android.gm": "Gmail",
  "com.google.android.apps.maps": "Google Maps",
  "com.google.android.apps.photos": "Google Photos",
  "com.instagram.android": "Instagram",
  "com.facebook.katana": "Facebook",
  "com.facebook.orca": "Messenger",
  "com.whatsapp": "WhatsApp",
  "com.zhiliaoapp.musically": "TikTok",
  "com.snapchat.android": "Snapchat",
  "com.discord": "Discord",
  "com.roblox.client": "Roblox",
  "com.spotify.music": "Spotify",
  "com.netflix.mediaclient": "Netflix",
  "com.amazon.avod.thirdpartyclient": "Prime Video",
  "com.twitch.android.app": "Twitch",
  "com.reddit.frontpage": "Reddit",
  "com.twitter.android": "X / Twitter",
  "com.linkedin.android": "LinkedIn",
  "com.pinterest": "Pinterest",
  "com.tinder": "Tinder",
  "com.badoo.mobile": "Badoo",
  "com.okcupid.okcupid": "OkCupid",
  "com.bumble.app": "Bumble",
};

const systemProcessPatterns = [
  "svchost",
  "ctfmon",
  "taskhostw",
  "rundll32",
  "dllhost",
  "conhost",
  "searchhost",
  "shellexperiencehost",
  "startmenuexperiencehost",
  "settingsynchost",
  "runtimebroker",
  "securityhealthsystray",
  "textinputhost",
  "wmiprvse",
  "fontdrvhost",
  "crashpad_handler",
  "update",
];

export function getAppDisplayName(processName: string): string {
  const lower = processName.toLowerCase();
  return appDisplayNames[lower] || processName;
}

export function isLikelySystemProcess(processName: string): boolean {
  const lower = processName.toLowerCase();
  return systemProcessPatterns.some((p) => lower.includes(p));
}
