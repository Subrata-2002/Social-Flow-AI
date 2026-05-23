"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon, Clock } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ScheduleToggleProps {
  scheduledFor: Date | null;
  onScheduleChange: (date: Date | null) => void;
}

export function ScheduleToggle({ scheduledFor, onScheduleChange }: ScheduleToggleProps) {
  const [isScheduled, setIsScheduled] = useState(!!scheduledFor);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(scheduledFor ?? undefined);
  const [timeValue, setTimeValue] = useState(
    scheduledFor ? format(scheduledFor, "HH:mm") : "12:00"
  );
  const [calendarOpen, setCalendarOpen] = useState(false);

  const handleToggle = (checked: boolean) => {
    setIsScheduled(checked);
    if (!checked) {
      onScheduleChange(null);
    } else if (selectedDate) {
      applyDateTime(selectedDate, timeValue);
    }
  };

  const applyDateTime = (date: Date, time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    const combined = new Date(date);
    combined.setHours(hours, minutes, 0, 0);
    if (combined < new Date()) {
      return;
    }
    onScheduleChange(combined);
  };

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date) {
      applyDateTime(date, timeValue);
      setCalendarOpen(false);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTimeValue(e.target.value);
    if (selectedDate) {
      applyDateTime(selectedDate, e.target.value);
    }
  };

  const now = new Date();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Schedule for later</p>
          <p className="text-xs text-zinc-500">Pick a date and time to publish automatically</p>
        </div>
        <Switch
          checked={isScheduled}
          onCheckedChange={handleToggle}
          aria-label="Toggle schedule"
        />
      </div>

      {isScheduled && (
        <div className="flex flex-wrap gap-3 items-center pl-1">
          {/* Date picker */}
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    "text-xs font-medium gap-2",
                    !selectedDate && "text-zinc-400"
                  )}
                  aria-label="Select date"
                >
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {selectedDate ? format(selectedDate, "MMM d, yyyy") : "Pick a date"}
                </Button>
              }
            />
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={handleDateSelect}
                disabled={(date) => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return date < today;
                }
                }
              />
            </PopoverContent>
          </Popover>

          {/* Time picker */}
          <div className="flex items-center gap-2 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-1.5 bg-white dark:bg-zinc-200">
            <Clock className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <input
              type="time"
              value={timeValue}
              onChange={handleTimeChange}
              min={
                selectedDate &&
                  selectedDate.toDateString() === new Date().toDateString()
                  ? format(new Date(), "HH:mm")
                  : undefined
              }
              className="text-xs font-medium bg-transparent outline-none text-zinc-700 dark:text-zinc-300 w-[70px]"
              aria-label="Select time"
            />
          </div>

          {/* Summary */}
          {scheduledFor && (
            <span className="text-xs text-violet-600 dark:text-violet-400 font-medium">
              Scheduled for {format(scheduledFor, "MMM d, yyyy 'at' h:mm a")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
