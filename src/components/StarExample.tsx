import { BookOpen } from "lucide-react";
import ReadAloudButton from "@/components/ReadAloudButton";

const STEPS = [
  {
    name: "Situation",
    meaning: "Where were you, and what was going on?",
    example: "In my final-year project, our team built a bus booking website. Two days before the demo, the booking page started taking about ten seconds to load.",
  },
  {
    name: "Task",
    meaning: "What was your job in it?",
    example: "I was responsible for that page, so I had to make it fast before the demo without breaking the booking flow.",
  },
  {
    name: "Action",
    meaning: "What did you do, step by step?",
    example: "I checked the network tab and saw that the page requested the seat list once for every bus. I changed it to one request for all the buses, added a loading indicator, and tested a booking again from start to finish.",
  },
  {
    name: "Result",
    meaning: "What changed because of what you did?",
    example: "The page loaded in under two seconds and the demo went smoothly. Since then I check the number of requests whenever a page feels slow.",
  },
];

const QUESTION = "Tell me about a time you solved a difficult problem.";

const StarExample = () => (
  <div className="mt-4 glass-card p-5">
    <div className="flex items-center gap-2 mb-3">
      <BookOpen className="h-4 w-4 text-secondary" />
      <span className="text-sm font-medium text-foreground">STAR Method, with an example</span>
      <ReadAloudButton text={STEPS.map((s) => s.example).join(" ")} />
    </div>
    <p className="text-sm text-foreground">Question: "{QUESTION}"</p>
    <ol className="mt-3 space-y-3">
      {STEPS.map((step) => (
        <li key={step.name}>
          <p className="text-sm font-semibold text-foreground">
            {step.name[0]} – {step.name} <span className="font-normal text-muted-foreground">({step.meaning})</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{step.example}</p>
        </li>
      ))}
    </ol>
    <p className="mt-3 text-xs text-muted-foreground">
      This is a made-up example. In an interview, use your own story, spend most of your time on Action, and give a real result.
    </p>
  </div>
);

export default StarExample;
