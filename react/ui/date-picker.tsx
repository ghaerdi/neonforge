"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import { format, isValid, type Locale, parse } from "date-fns";
import { enUS as enUSLocale } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * NEONFORGE date picker — Input + Calendar + Popover composition.
 * Users can type a date manually or pick from the calendar.
 *
 * Pass a `locale` from `date-fns/locale` for i18n:
 *   import { es } from "date-fns/locale";
 *   <DatePicker locale={es} />
 */
function DatePicker({
  value,
  onSelect,
  locale = enUSLocale,
  placeholder = "Pick a date",
  disabled,
  calendarDisabled,
  startMonth,
  endMonth,
  className,
  align = "start",
  monthFormat = "short",
}: {
  value?: Date;
  onSelect?: (date: Date | undefined) => void;
  locale?: Locale;
  placeholder?: string;
  disabled?: boolean;
  calendarDisabled?: React.ComponentProps<typeof Calendar>["disabled"];
  startMonth?: Date;
  endMonth?: Date;
  className?: string;
  align?: "start" | "center" | "end";
  monthFormat?: Intl.DateTimeFormatOptions["month"];
}) {
  const [open, setOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState("");
  const [isTyping, setIsTyping] = React.useState(false);

  const fmt = (date: Date, pattern: string) =>
    format(date, pattern, { locale });

  // Sync input with external value when not typing
  React.useEffect(() => {
    if (!isTyping) {
      setInputValue(value ? fmt(value, "PPP") : "");
    }
  }, [value, isTyping, locale]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setInputValue(raw);
    setIsTyping(true);

    // Try parsing common formats
    const parsed = tryParseDate(raw);
    if (parsed) {
      onSelect?.(parsed);
    }
  };

  const handleInputBlur = () => {
    setIsTyping(false);
    const parsed = tryParseDate(inputValue);
    if (parsed) {
      setInputValue(fmt(parsed, "PPP"));
      onSelect?.(parsed);
    } else if (inputValue.trim() === "") {
      onSelect?.(undefined);
    } else if (value) {
      // Revert to last valid value
      setInputValue(fmt(value, "PPP"));
    } else {
      setInputValue("");
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const parsed = tryParseDate(inputValue);
      if (parsed) {
        setInputValue(fmt(parsed, "PPP"));
        setIsTyping(false);
        setOpen(false);
      }
    }
    if (e.key === "Escape") {
      setIsTyping(false);
      setInputValue(value ? fmt(value, "PPP") : "");
      setOpen(false);
    }
  };

  const handleCalendarSelect = (date: Date | undefined) => {
    onSelect?.(date);
    setIsTyping(false);
    if (date) {
      setInputValue(fmt(date, "PPP"));
    }
    setOpen(false);
  };

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <Input
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onKeyDown={handleInputKeyDown}
        onFocus={() => {
          setIsTyping(true);
          setInputValue(value ? fmt(value, "PPP") : "");
        }}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          "w-fit min-w-[10rem] justify-start gap-2 pr-9 font-mono text-sm font-normal",
          !value && !inputValue && "text-muted-foreground",
        )}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled={disabled}
            className="absolute right-0 top-0 h-full w-9 rounded-l-none hover:bg-transparent"
          >
            <CalendarIcon className="size-4 shrink-0 text-muted-foreground hover:text-primary" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align={align}
          className="w-auto border-glass-border bg-popover/95 p-0 backdrop-blur-2xl"
        >
          <Calendar
            mode="single"
            selected={value}
            onSelect={handleCalendarSelect}
            autoFocus
            locale={locale}
            monthFormat={monthFormat}
            disabled={calendarDisabled}
            startMonth={startMonth}
            endMonth={endMonth}
            className="border-0 bg-transparent shadow-none"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

/**
 * Try parsing a string as a date using common formats.
 */
function tryParseDate(input: string): Date | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;

  const formats = [
    "PPP", // "April 1st, 2025"
    "MM/dd/yyyy", // "04/01/2025"
    "MM-dd-yyyy", // "04-01-2025"
    "MM.dd.yyyy", // "04.01.2025"
    "yyyy-MM-dd", // "2025-04-01"
    "MMM d, yyyy", // "Apr 1, 2025"
    "M/d/yyyy", // "4/1/2025"
    "d/M/yyyy", // "1/4/2025"
  ];

  for (const fmt of formats) {
    try {
      const parsed = parse(trimmed, fmt, new Date());
      if (isValid(parsed)) return parsed;
    } catch {
      // continue
    }
  }

  // Fallback: native Date parsing
  const native = new Date(trimmed);
  if (isValid(native)) return native;

  return undefined;
}

export { DatePicker };
