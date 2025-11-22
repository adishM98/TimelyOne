"use client"

import { useEffect, useState } from "react"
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
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Textarea } from "@/components/ui/textarea"
import { CalendarIcon, Clock, Trash2, Video, Copy, X } from "lucide-react"
import { toast } from "sonner"
import type { CalendarEvent } from "@/types/calendar"

const eventSchema = z.object({
  title: z.string().min(1, "Title is required"),
  startDate: z.date(),
  startTime: z.string(),
  endTime: z.string(),
  location: z.string().optional(),
  description: z.string().optional(),
  calendarId: z.string().min(1, "Please select a calendar"),
  isAllDay: z.boolean(),
  addGoogleMeet: z.boolean().optional(),
}).refine((data) => {
  // Skip validation if all-day event
  if (data.isAllDay) return true

  // Validate endTime is after startTime
  const [startHours, startMinutes] = data.startTime.split(':').map(Number)
  const [endHours, endMinutes] = data.endTime.split(':').map(Number)
  const startMinutesTotal = startHours * 60 + startMinutes
  const endMinutesTotal = endHours * 60 + endMinutes

  return endMinutesTotal > startMinutesTotal
}, {
  message: "End time must be after start time",
  path: ["endTime"],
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
      endTime: event?.endTime ? format(event.endTime, "HH:mm") : "10:00",
      calendarId: connectedCalendars[0]?.id || "",
      isAllDay: false,
      addGoogleMeet: false,
    },
  })

  const selectedDate = watch("startDate")
  const isAllDay = watch("isAllDay")
  const addGoogleMeet = watch("addGoogleMeet")
  const startTime = watch("startTime")
  const endTime = watch("endTime")

  // Attendees state management
  const [attendees, setAttendees] = useState<string[]>([])
  const [currentEmail, setCurrentEmail] = useState("")

  // Auto-fill end time when start time changes
  useEffect(() => {
    if (!isAllDay && startTime) {
      const [startHours, startMinutes] = startTime.split(':').map(Number)

      // Calculate what the end time should be (1 hour after start)
      const startDate = new Date()
      startDate.setHours(startHours, startMinutes)
      const calculatedEnd = new Date(startDate.getTime() + 60 * 60 * 1000) // +1 hour
      const calculatedEndTime = format(calculatedEnd, 'HH:mm')

      // Only update if end time is not manually set or if end time is before start time
      if (endTime) {
        const [endHours, endMinutes] = endTime.split(':').map(Number)
        const startMinutesTotal = startHours * 60 + startMinutes
        const endMinutesTotal = endHours * 60 + endMinutes

        // If end is before start, auto-correct it
        if (endMinutesTotal <= startMinutesTotal) {
          setValue('endTime', calculatedEndTime)
        }
      } else {
        // If no end time, set default 1 hour
        setValue('endTime', calculatedEndTime)
      }
    }
  }, [startTime, isAllDay, setValue, endTime])

  useEffect(() => {
    if (event) {
      reset({
        title: event.title,
        startDate: new Date(event.startTime),
        startTime: format(event.startTime, "HH:mm"),
        endTime: format(event.endTime, "HH:mm"),
        location: event.location || "",
        description: event.description || "",
        calendarId: event.calendarId,
        isAllDay: event.isAllDay || false,
        addGoogleMeet: false,
      })
      // Populate attendees from event
      if (event.attendees && Array.isArray(event.attendees)) {
        const emails = event.attendees.map(a => typeof a === 'string' ? a : a.email)
        setAttendees(emails.filter(Boolean))
      } else {
        setAttendees([])
      }
      setCurrentEmail("")
    } else if (initialDate) {
      reset({
        title: "",
        startDate: initialDate,
        startTime: format(initialDate, "HH:mm"),
        endTime: format(new Date(initialDate.getTime() + 60 * 60 * 1000), "HH:mm"), // +1 hour
        calendarId: connectedCalendars[0]?.id || "",
        isAllDay: false,
        addGoogleMeet: false,
      })
      setAttendees([])
      setCurrentEmail("")
    }
  }, [event, initialDate, reset, connectedCalendars])

  // Handle adding attendee
  const handleAddAttendee = () => {
    const email = currentEmail.trim()
    if (email && !attendees.includes(email)) {
      setAttendees([...attendees, email])
      setCurrentEmail("")
    }
  }

  // Handle removing attendee
  const handleRemoveAttendee = (emailToRemove: string) => {
    setAttendees(attendees.filter(email => email !== emailToRemove))
  }

  // Handle Enter key in email input
  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddAttendee()
    }
  }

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
      // For timed events, use the specified start and end times
      const [startHours, startMinutes] = data.startTime.split(":").map(Number)
      const [endHours, endMinutes] = data.endTime.split(":").map(Number)

      startTime = new Date(data.startDate)
      startTime.setHours(startHours, startMinutes, 0, 0)

      endTime = new Date(data.startDate)
      endTime.setHours(endHours, endMinutes, 0, 0)

      // Handle case where end time is next day (e.g., 23:00 to 01:00)
      if (endTime <= startTime) {
        endTime.setDate(endTime.getDate() + 1)
      }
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
      addGoogleMeet: data.addGoogleMeet,
      attendees,
    })

    onClose()
    reset()
    setAttendees([])
    setCurrentEmail("")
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
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{event ? "Edit Meeting" : "New Meeting"}</DialogTitle>
          <DialogDescription>
            {event ? "Update meeting details" : "Create a new calendar event"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0">
          <div className="space-y-5 overflow-y-auto pr-2 flex-1">

            {/* GROUP 1: MAIN DETAILS */}
            <div className="space-y-3">
              {/* Title */}
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-sm font-medium">Title *</Label>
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

              {/* Calendar Selection */}
              <div className="space-y-1.5">
                <Label htmlFor="calendarId" className="text-sm font-medium">Calendar *</Label>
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
            </div>

            <Separator />

            {/* GROUP 2: DATE & TIME */}
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Date & Time
              </div>

              {/* 3-Column Grid: Date, Start, End */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Date */}
                <div className="space-y-1.5">
                  <Label className="text-xs">Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal text-sm"
                      >
                        <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                        {selectedDate ? format(selectedDate, "MMM d") : "Pick"}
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

                {/* Start Time */}
                <div className="space-y-1.5">
                  <Label htmlFor="startTime" className="text-xs">Start *</Label>
                  <Input
                    id="startTime"
                    type="time"
                    {...register("startTime")}
                    disabled={isAllDay}
                    className="text-sm"
                  />
                </div>

                {/* End Time */}
                <div className="space-y-1.5">
                  <Label htmlFor="endTime" className="text-xs">End *</Label>
                  <Input
                    id="endTime"
                    type="time"
                    {...register("endTime")}
                    disabled={isAllDay}
                    className="text-sm"
                  />
                  {errors.endTime && (
                    <p className="text-xs text-destructive">{errors.endTime.message}</p>
                  )}
                </div>
              </div>

              {/* All Day Toggle */}
              <div className="flex items-center gap-2 px-1">
                <Switch
                  id="isAllDay"
                  checked={isAllDay}
                  onCheckedChange={(checked) => setValue("isAllDay", checked)}
                />
                <Label htmlFor="isAllDay" className="text-sm cursor-pointer">
                  All-day event
                </Label>
              </div>
            </div>

            <Separator />

            {/* GROUP 3: MEETING OPTIONS (Collapsible) */}
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Meeting Options
              </div>

              <Accordion
                type="single"
                collapsible
                defaultValue={event && (attendees.length > 0 || event.location || event.meetLink) ? "options" : undefined}
                className="border rounded-lg"
              >
                <AccordionItem value="options" className="border-none">
                  <AccordionTrigger className="px-3 py-2.5 text-sm font-medium hover:no-underline">
                    More options
                  </AccordionTrigger>
                  <AccordionContent className="px-3 pb-3">
                    <div className="space-y-4 pt-1">

                      {/* Add Guests */}
                      <div className="space-y-1.5">
                        <Label htmlFor="guests" className="text-sm font-medium">Add guests</Label>
                        <div className="space-y-2">
                          {/* Display attendees as badges */}
                          {attendees.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 p-2.5 rounded-md border bg-muted/20 min-h-[40px]">
                              {attendees.map((email) => (
                                <Badge
                                  key={email}
                                  variant="secondary"
                                  className="gap-1.5 pl-2.5 pr-1.5 py-1 text-xs"
                                >
                                  {email}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveAttendee(email)}
                                    className="ml-0.5 hover:bg-background/80 rounded-full p-0.5 transition-colors"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </Badge>
                              ))}
                            </div>
                          )}
                          {/* Email input */}
                          <div className="space-y-1">
                            <Input
                              id="guests"
                              type="email"
                              value={currentEmail}
                              onChange={(e) => setCurrentEmail(e.target.value)}
                              onKeyDown={handleEmailKeyDown}
                              placeholder="Add email address..."
                              className="text-sm"
                            />
                            <p className="text-xs text-muted-foreground">Press Enter to add</p>
                          </div>
                        </div>
                      </div>

                      {/* Location */}
                      <div className="space-y-1.5">
                        <Label htmlFor="location" className="text-sm font-medium">Location</Label>
                        <Input
                          id="location"
                          {...register("location")}
                          placeholder="Add location or video link"
                          className="text-sm"
                        />
                      </div>

                      {/* Google Meet Toggle */}
                      <div className="flex items-center justify-between rounded-lg border p-2.5">
                        <div className="space-y-0.5 flex-1">
                          <div className="flex items-center gap-2">
                            <Video className="h-4 w-4 text-muted-foreground" />
                            <Label htmlFor="addGoogleMeet" className="text-sm cursor-pointer font-medium">
                              Add Google Meet
                            </Label>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {addGoogleMeet
                              ? "A video conference link will be created"
                              : "Add video conferencing to this event"}
                          </div>
                        </div>
                        <Switch
                          id="addGoogleMeet"
                          checked={addGoogleMeet}
                          onCheckedChange={(checked) => setValue("addGoogleMeet", checked)}
                        />
                      </div>

                      {/* Show meet link if editing event with existing meet link */}
                      {event?.meetLink && (
                        <div className="space-y-1.5">
                          <Label className="text-sm font-medium">Google Meet Link</Label>
                          <div className="flex gap-2">
                            <Input
                              value={event.meetLink}
                              readOnly
                              className="flex-1 text-sm"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => {
                                navigator.clipboard.writeText(event.meetLink!)
                                toast.success("Meet link copied!")
                              }}
                              title="Copy link"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(event.meetLink!, '_blank')}
                            >
                              Join
                            </Button>
                          </div>
                        </div>
                      )}

                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <Separator />

            {/* GROUP 4: DESCRIPTION */}
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Description
              </div>
              <Textarea
                id="description"
                {...register("description")}
                placeholder="Add description"
                className="min-h-[48px] resize-none text-sm"
              />
            </div>

          </div>

          <DialogFooter className="gap-2 flex-shrink-0 pt-4 border-t mt-4">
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
