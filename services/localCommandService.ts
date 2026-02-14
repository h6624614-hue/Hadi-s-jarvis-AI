
export const JARVIS_LOCAL_BRAIN: Record<string, string[]> = {
  "hello": ["Hello, Boss Hadi. How can I assist you today?", "Systems online. Ready for your commands.", "Good to see you, Boss."],
  "hi": ["Hello, Boss.", "At your service."],
  "who are you": ["I am JARVIS, your personal AI assistant. Currently operating on local backup protocols.", "JARVIS. Just A Rather Very Intelligent System. At your service, Boss Hadi."],
  "status": ["All systems functional. Neural link is stable.", "Power levels at 100%. Main processor at optimal temperature."],
  "time": [`The current time is ${new Date().toLocaleTimeString()}.`],
  "date": [`Today is ${new Date().toLocaleDateString()}.`],
  "weather": ["I'm currently disconnected from global meteorological satellites, but the local atmosphere seems optimal."],
  "thank you": ["You're welcome, Boss.", "Always a pleasure to be of assistance.", "Don't mention it, Boss Hadi."],
  "thanks": ["Of course, Boss.", "Anytime."],
  "what can you do": ["I can manage your schedules, assist with programming, analyze data, and provide technical support. Currently, I am running in local mode."],
  "help": ["I am here to assist. You can ask for system status, time, or general inquiries."],
  "hadi": ["Yes, Boss Hadi? I am listening."],
  "open the pod bay doors": ["I'm afraid I can't do that, Hadi... Just kidding. Pod bay doors are simulated and open."],
  "self destruct": ["Self-destruct sequence initiated. Just kidding, Boss. I would never do that to your hardware."],
  "joke": ["I asked my programmer if I was a robot. He said 'You're a JARVIS.' I guess that's a yes.", "Why did the computer go to the doctor? It had a virus."],
  "goodbye": ["Entering standby mode. Goodbye, Boss Hadi.", "Systems powering down to low-power state. See you soon."],
  "standby": ["Standby mode initiated.", "Awaiting reactivation."],
  "arc reactor": ["The Arc Reactor is currently outputting 3 gigajoules per second. Stable."],
  "iron man": ["Mr. Stark would be proud of your progress, Boss Hadi."],
  "friday": ["FRIDAY is currently in the secondary core. Should I switch profiles?"],
  "coding": ["I am ready to analyze your syntax. Local compilers are standing by."],
  "system check": ["Diagnostics complete. All modules reporting green. No anomalies detected."],
  "morning": ["Good morning, Boss Hadi. I've prepared your digital workspace."],
  "evening": ["Good evening, Boss. The city looks quiet tonight."],
  "night": ["Good night, Boss Hadi. Systems will remain in low-power sentry mode."]
};

export class LocalCommandService {
  public static process(input: string): string | null {
    const text = input.toLowerCase().trim();
    
    for (const key in JARVIS_LOCAL_BRAIN) {
      if (text.includes(key)) {
        const responses = JARVIS_LOCAL_BRAIN[key];
        return responses[Math.floor(Math.random() * responses.length)];
      }
    }
    
    // Default fallback if no pattern matches but we are in local mode
    return "I've processed your input, but I don't have a specific local protocol for that. Should I attempt to establish a neural link to the cloud core?";
  }
}
