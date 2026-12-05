import { motion } from "framer-motion";
import { ClipboardList, CheckCircle2, XCircle } from "lucide-react";
import { CardHeader, MotionCard } from "@/components/common/Card";

interface AttendanceRecord {
  date: string;
  status: "present" | "absent";
  time?: string;
}

const records: AttendanceRecord[] = [
  { date: "Mon, Feb 10", status: "present", time: "07:52" },
  { date: "Tue, Feb 11", status: "present", time: "07:48" },
  { date: "Wed, Feb 12", status: "absent" },
  { date: "Thu, Feb 13", status: "present", time: "07:55" },
  { date: "Fri, Feb 14", status: "present", time: "07:50" },
];

const AttendanceHistory = () => (
  <MotionCard delay={0.1}>
    <CardHeader
      icon={ClipboardList}
      color="bg-cyan/20 text-cyan"
      title="Attendance History"
      subtitle="This week's records"
    />

    <div className="space-y-2">
      {records.map((r, i) => (
        <motion.div
          key={r.date}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05 }}
          className="flex items-center justify-between p-3 rounded-lg bg-secondary/40"
        >
          <div className="flex items-center gap-3">
            {r.status === "present" ? (
              <CheckCircle2 size={16} className="text-emerald" />
            ) : (
              <XCircle size={16} className="text-destructive" />
            )}
            <span className="text-sm font-medium">{r.date}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {r.time ?? "—"}
          </span>
        </motion.div>
      ))}
    </div>
  </MotionCard>
);

export default AttendanceHistory;
