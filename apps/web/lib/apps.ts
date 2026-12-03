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

export type AppCategory =
  | "Social & Chat"
  | "Games"
  | "Video & Music"
  | "Browsing"
  | "Productivity"
  | "Other";

const categoryRules: { category: AppCategory; keywords: string[] }[] = [
  {
    category: "Social & Chat",
    keywords: [
      "discord",
      "slack",
      "teams",
      "whatsapp",
      "instagram",
      "snapchat",
      "tiktok",
      "musically",
      "facebook",
      "messenger",
      "twitter",
      "reddit",
      "telegram",
      "signal",
    ],
  },
  {
    category: "Games",
    keywords: [
      "roblox",
      "minecraft",
      "fortnite",
      "steam",
      "epicgames",
      "leagueoflegends",
      "valorant",
      "xbox",
      "origin",
      "battle.net",
    ],
  },
  {
    category: "Video & Music",
    keywords: ["youtube", "spotify", "netflix", "twitch", "prime video", "avod", "vlc", "disney"],
  },
  {
    category: "Browsing",
    keywords: ["chrome", "msedge", "firefox", "safari", "brave", "opera", "arc"],
  },
  {
    category: "Productivity",
    keywords: [
      "notepad",
      "code",
      "word",
      "excel",
      "powerpnt",
      "outlook",
      "gmail",
      "calculator",
      "onenote",
      "docs",
      "powershell",
      "cmd",
    ],
  },
];

export function getAppCategory(processName: string): AppCategory {
  const lower = processName.toLowerCase();
  for (const rule of categoryRules) {
    if (rule.keywords.some((k) => lower.includes(k))) {
      return rule.category;
    }
  }
  return "Other";
}

export function getAppDisplayName(processName: string): string {
  const lower = processName.toLowerCase();
  return appDisplayNames[lower] || processName;
}

export function isLikelySystemProcess(processName: string): boolean {
  const lower = processName.toLowerCase();
  return systemProcessPatterns.some((p) => lower.includes(p));
}
