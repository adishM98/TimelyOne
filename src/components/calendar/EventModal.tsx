"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Clock, Trash2 } from "lucide-react"
import type { CalendarEvent } from "@/types/calendar"

const eventSchema = z.object({
  title: z.string().min(1, "Title is required"),
  startDate: z.date(),
  startTime: z.string(),
  duration: z.number().min(15, "Minimum duration is 15 minutes"),
  location: z.string().optional(),
  description: z.string().optional(),
  calendarId: z.string().min(1, "Please select a calendar"),
  isAllDay: z.boolean(),
})

type EventFormData = z.infer<typeof eventSchema>

interface EventModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (event: Omit<CalendarEvent, "id">) => void
  onDelete?: (eventId: string) => void
  event?: CalendarEvent | null
  initialDate?: Date
  connectedCalendars: Array<{ id: string; name: string; color: string }>
}

const DURATION_PRESETS = [
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "45 min", value: 45 },
  { label: "1 hour", value: 60 },
  { label: "1.5 hours", value: 90 },
  { label: "2 hours", value: 120 },
]

export function EventModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  event,
  initialDate,
  connectedCalendars,
}: EventModalProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<EventFormData>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: "",
      startDate: initialDate || new Date(),
      startTime: event?.startTime ? format(event.startTime, "HH:mm") : "09:00",
      duration: 60,
      calendarId: connectedCalendars[0]?.id || "",
      isAllDay: false,
    },
  })

  const selectedDate = watch("startDate")
  const isAllDay = watch("isAllDay")

  useEffect(() => {
    if (event) {
      reset({
        title: event.title,
        startDate: new Date(event.startTime),
        startTime: format(event.startTime, "HH:mm"),
        duration: Math.round(
          (event.endTime.getTime() - event.startTime.getTime()) / 60000
        ),
        location: event.location || "",
        description: event.description || "",
        calendarId: event.calendarId,
        isAllDay: event.isAllDay || false,
      })
    } else if (initialDate) {
      reset({
        title: "",
        startDate: initialDate,
        startTime: format(initialDate, "HH:mm"),
        duration: 60,
        calendarId: connectedCalendars[0]?.id || "",
        isAllDay: false,
      })
    }
  }, [event, initialDate, reset, connectedCalendars])

  const onSubmit = (data: EventFormData) => {
    let startTime: Date
    let endTime: Date

    if (data.isAllDay) {
      // For all-day events, set time to start of day and end of day
      startTime = new Date(data.startDate)
      startTime.setHours(0, 0, 0, 0)
      endTime = new Date(data.startDate)
      endTime.setHours(23, 59, 59, 999)
    } else {
      // For timed events, use the specified time
      const [hours, minutes] = data.startTime.split(":").map(Number)
      startTime = new Date(data.startDate)
      startTime.setHours(hours, minutes, 0, 0)
      endTime = new Date(startTime)
      endTime.setMinutes(endTime.getMinutes() + data.duration)
    }

    const selectedCalendar = connectedCalendars.find(
      (cal) => cal.id === data.calendarId
    )

    onSave({
      title: data.title,
      startTime,
      endTime,
      description: data.description,
      location: data.location,
      calendarId: data.calendarId,
      calendarColor: selectedCalendar?.color,
      calendarName: selectedCalendar?.name,
      status: "confirmed",
      isAllDay: data.isAllDay,
    })

    onClose()
    reset()
  }

  const handleDelete = () => {
    if (event && onDelete) {
      onDelete(event.id)
      onClose()
      reset()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{event ? "Edit Meeting" : "New Meeting"}</DialogTitle>
          <DialogDescription>
            {event ? "Update meeting details" : "Create a new calendar event"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              {...register("title")}
              placeholder="Meeting title"
              autoFocus
            />
            {errors.title && (
              <p className="text-sm text-destructive">{errors.title.message}</p>
            )}
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label>Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setValue("startDate", date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* All Day Toggle */}
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label htmlFor="isAllDay" className="text-base cursor-pointer">
                All Day Event
              </Label>
              <div className="text-sm text-muted-foreground">
                Event lasts the entire day
              </div>
            </div>
            <Switch
              id="isAllDay"
              checked={isAllDay}
              onCheckedChange={(checked) => setValue("isAllDay", checked)}
            />
          </div>

          {/* Time and Duration */}
          {!isAllDay && (
            <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">Start Time *</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="startTime"
                  type="time"
                  {...register("startTime")}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Duration *</Label>
              <Select
                value={watch("duration")?.toString()}
                onValueChange={(value) => setValue("duration", parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  {DURATION_PRESETS.map((preset) => (
                    <SelectItem key={preset.value} value={preset.value.toString()}>
                      {preset.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            </div>
          )}

          {/* Calendar Selection */}
          <div className="space-y-2">
            <Label htmlFor="calendarId">Calendar *</Label>
            <Select
              value={watch("calendarId")}
              onValueChange={(value) => setValue("calendarId", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select calendar" />
              </SelectTrigger>
              <SelectContent>
                {connectedCalendars.map((cal) => (
                  <SelectItem key={cal.id} value={cal.id}>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: cal.color }}
                      />
                      {cal.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="location">Location (optional)</Label>
            <Input
              id="location"
              {...register("location")}
              placeholder="Add location or video link"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <textarea
              id="description"
              {...register("description")}
              placeholder="Add description"
              className="w-full min-h-[80px] px-3 py-2 rounded-md border border-input bg-background text-sm resize-none"
            />
          </div>

          <DialogFooter className="gap-2">
            {event && onDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                className="mr-auto"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {event ? "Update" : "Create"} Meeting
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
