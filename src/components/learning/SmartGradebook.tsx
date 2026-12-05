import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { CardHeader } from "@/components/common/Card";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";

export interface CompetencyData {
  subject: string;
  score: number;
  fullMark: number;
}

interface SmartGradebookProps {
  data: CompetencyData[];
}

const SmartGradebook = ({ data }: SmartGradebookProps) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.1 }}
    className="glass-card p-5"
  >
    <CardHeader
      className="mb-4"
      icon={BarChart3}
      color="bg-primary/20 text-primary"
      title="Smart Gradebook"
      subtitle="Your competency radar"
    />

    <div className="w-full h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid
            stroke="hsl(var(--glass-border) / 0.15)"
            strokeDasharray="3 3"
          />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={false}
            axisLine={false}
          />
          <Radar
            name="Competency"
            dataKey="score"
            stroke="hsl(var(--primary))"
            fill="hsl(var(--primary))"
            fillOpacity={0.25}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  </motion.div>
);

export default SmartGradebook;
