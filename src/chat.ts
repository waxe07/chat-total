export type Person = { name: string; avatar: string; color: string };
export type Message = { who: string; mine: boolean; time: string; minute: number; day: string; text?: string; photo?: string; album?: string[] };
/** One line: who (w - waxe, other letters - people), time, then text. @name - photo, @a+b+c - album, the words after it are the caption. */
export const talk = (days: [string, string][]): Message[] => days.flatMap(([day, lines]) => lines.trim().split('\n').map((line) => message(day, line)));
export function message(day: string, line: string): Message {
  const [, who, time, rest] = /^(\S) (\d\d:\d\d) (.+)$/.exec(line.trim())!, [h, m] = time.split(':').map(Number);
  const base = { who, mine: who === 'w', time, minute: h * 60 + m, day }, media = /^@([\w+]+) ?(.*)$/.exec(rest);
  if (!media) return { ...base, text: rest };
  const ids = media[1].split('+');
  return { ...base, ...(ids.length > 1 ? { album: ids } : { photo: ids[0] }), text: media[2] || undefined };
}

export const CHAT: { name: string; avatar: string; status: string; people?: Record<string, Person>; messages: Message[] } = {
  name: 'Tomas Weber', avatar: 'tomas', status: 'online', messages: talk([
    ['Today', `
      t 11:40 Landed. The client is free at one
      w 11:42 Where do you want to sit down with them?
      t 11:58 @espresso Here, two minutes from their office
      w 12:03 Perfect. Write down everything you pay for
      t 12:10 Taxi from the airport $38
      w 17:20 I paid for the dinner, $64
      t 17:31 Printing the samples was $45
      w 17:32 And coffee $9
      t 18:30 Good day! How much is it in total? I need one number for the report`]]),
};
