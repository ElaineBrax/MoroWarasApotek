import React, { useState, useMemo, useEffect } from "react";
import {
  Box,
  Typography,
  IconButton,
  Badge,
  Button,
  Divider,
  useTheme,
  alpha,
  Chip,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
} from "@mui/material";
import {
  ChevronLeft,
  ChevronRight,
  Today,
  Add,
  NotificationsNone,
  Settings,
  Close,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, addWeeks, subWeeks } from "date-fns";
import client from "../client"; // your axios instance

const Main = styled(Box)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  height: "100vh",
  overflow: "hidden",
  backgroundColor: theme.palette.mode === 'dark' 
    ? theme.palette.background.default 
    : "#f6f8f6",
}));

const CalendarContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  overflow: "auto",
  height: "100%",
  backgroundColor: theme.palette.mode === 'dark' 
    ? theme.palette.background.default 
    : "#f6f8f6",
}));

const CalendarGrid = styled(Box)({
  display: "grid",
  gridTemplateColumns: "80px repeat(7, 1fr)",
  minWidth: "1200px",
  height: "100%",
});

const TimeSlot = styled(Box)(({ theme }) => ({
  height: "48px",
  borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
  borderRight: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  fontSize: "0.7rem",
  fontWeight: 500,
  color: theme.palette.text.disabled,
  position: "sticky",
  left: 0,
  backgroundColor: theme.palette.background.paper,
  zIndex: 5,
}));

const DayCell = styled(Box)(({ theme }) => ({
  height: "48px",
  borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
  padding: theme.spacing(0.25),
  position: "relative",
  overflow: "hidden",
}));

const AppointmentCard = styled(Box)(({ theme }) => ({
  height: "100%",
  backgroundColor: alpha(theme.palette.primary.main, 0.2),
  borderLeft: `4px solid ${theme.palette.primary.main}`,
  borderRadius: `0 ${theme.shape.borderRadius}px ${theme.shape.borderRadius}px 0`,
  padding: theme.spacing(0.5, 0.75),
  overflow: "hidden",
  display: "flex",
  flexDirection: "column",
  cursor: "pointer",
  transition: "transform 0.2s, box-shadow 0.2s",
  "&:hover": {
    transform: "translateY(-2px)",
    boxShadow: theme.shadows[4],
    zIndex: 10,
  },
}));

// Generate time slots every 15 minutes from 8 AM to 7 PM
const generateTimeSlots = () => {
  const slots = [];
  for (let hour = 8; hour <= 19; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const displayHour = hour > 12 ? hour - 12 : hour;
      const ampm = hour >= 12 ? 'PM' : 'AM';
      slots.push({
        hour,
        minute,
        display: `${displayHour}:${minute.toString().padStart(2, '0')} ${ampm}`,
        value: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`,
      });
    }
  }
  return slots;
};

// Generate time options for the dropdown (every 15 minutes)
const timeOptions = generateTimeSlots();

export default function DoctorCheckupCalendar() {
    const theme = useTheme();
    const token = localStorage.getItem("token");
    const [currentDate, setCurrentDate] = useState(new Date());
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [newAppointment, setNewAppointment] = useState({
        patientName: "",
        date: new Date(),
        time: "09:00",
    });

    // Get week days based on current date
    const weekDays = useMemo(() => {
        const start = startOfWeek(currentDate, { weekStartsOn: 1 }); // Start from Monday
        const end = endOfWeek(currentDate, { weekStartsOn: 1 });
        return eachDayOfInterval({ start, end }).map(date => ({
        date,
        day: format(date, "EEE"),
        dateNum: format(date, "d"),
        isToday: isSameDay(date, new Date()),
        isWeekend: format(date, "i") > 5, // Saturday or Sunday
        }));
    }, [currentDate]);

    // Get start and end dates for the current week
    const weekRange = useMemo(() => {
        const start = startOfWeek(currentDate, { weekStartsOn: 1 });
        const end = endOfWeek(currentDate, { weekStartsOn: 1 });
        return {
            startDate: format(start, "yyyy-MM-dd"),
            endDate: format(end, "yyyy-MM-dd")
        };
    }, [currentDate]);

    // Fetch appointments only for the current week
    async function fetchAppointmentsByDateRange() {
        try {
            setLoading(true);
            const response = await client.get("/getAppointmentByUser", {
                params: {
                    startDate: weekRange.startDate,
                    endDate: weekRange.endDate
                },
                headers: {
                    Authorization: `${token}`,
                }
            });
            setAppointments(response.data.appointment.appointment);
        } catch (err) {
            console.error("Failed to load appointments:", err);
        } finally {
            setLoading(false);
        }
    }

    // Fetch appointments when date range changes
    useEffect(() => {
        fetchAppointmentsByDateRange();
    }, [weekRange.startDate, weekRange.endDate]);

    useEffect(() => {
        fetchAppointmentsByDateRange();
    }, []);

    const handlePreviousWeek = () => {
        setCurrentDate(prev => subWeeks(prev, 1));
    };

    const handleNextWeek = () => {
        setCurrentDate(prev => addWeeks(prev, 1));
    };

    const handleToday = () => {
        setCurrentDate(new Date());
    };

    const getAppointmentsForTimeSlot = (date, hour, minute) => {
        return appointments.filter(apt => 
        isSameDay(new Date(apt.date), date) && 
        new Date(apt.date).getHours() === hour && 
        new Date(apt.date).getMinutes() === minute
        );
    };

    const handleAppointmentClick = (appointment) => {
        setSelectedAppointment(appointment);
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setSelectedAppointment(null);
        setNewAppointment({
            patientName: "",
            date: new Date(),
            time: "09:00",
        });
    };

    const handleAddAppointment = async () => {
        try {
            const [hours, minutes] = newAppointment.time.split(':').map(Number);
            const appointmentDate = new Date(newAppointment.date);
            appointmentDate.setHours(hours, minutes);

            const payload = {
                patientName: newAppointment.patientName,
                date: appointmentDate.toISOString(),
            };

            const response = await client.post("/addAppointmentByUser", payload, {
                headers: {
                    Authorization: `${token}`,
                }
            });

            // Add the new appointment to the local state
            const newApt = {
                id: response.data.id || appointments.length + 1,
                ...payload,
                date: appointmentDate,
            };

            setAppointments([...appointments, newApt]);
            handleCloseDialog();
            
        } catch (err) {
            console.error("Failed to add appointment:", err);
            alert("Failed to add appointment. Please try again.");
        }
    };

    // const handleDeleteAppointment = async (id) => {
    //     try {
    //         await client.delete(`/deleteAppointment/${id}`, {
    //             headers: {
    //                 Authorization: `${token}`,
    //             }
    //         });
            
    //         setAppointments(appointments.filter(apt => apt.id !== id));
    //         handleCloseDialog();
            
    //     } catch (err) {
    //         console.error("Failed to delete appointment:", err);
    //         alert("Failed to delete appointment. Please try again.");
    //     }
    // };

    // Generate all time slots for the grid (15-minute intervals)
    const timeSlots = useMemo(() => {
        const slots = [];
        for (let hour = 8; hour <= 19; hour++) {
            for (let minute = 0; minute < 60; minute += 15) {
                slots.push({ hour, minute });
            }
        }
        return slots;
    }, []);

    return (
        <Main sx={{height: "100%"}}>
            {/* Top Toolbar */}
            <Paper 
                elevation={0}
                sx={{ 
                    px: 3, 
                    py: 1.5, 
                    borderBottom: 1, 
                    borderColor: alpha(theme.palette.primary.main, 0.1),
                    bgcolor: "background.paper",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 2,
                }}
            >
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Typography variant="h6" fontWeight="bold">Check-up Calendar</Typography>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Box sx={{ display: "flex", alignItems: "center", border: 1, borderColor: alpha(theme.palette.primary.main, 0.2), borderRadius: 2 }}>
                        <IconButton size="small" onClick={handlePreviousWeek}>
                            <ChevronLeft fontSize="small" />
                        </IconButton>
                        <Typography variant="body2" fontWeight="bold" sx={{ px: 2 }}>
                            {format(weekDays[0].date, "MMM d")} - {format(weekDays[6].date, "MMM d, yyyy")}
                        </Typography>
                        <IconButton size="small" onClick={handleNextWeek}>
                            <ChevronRight fontSize="small" />
                        </IconButton>
                    </Box>
                    
                    <Button variant="outlined" startIcon={<Today />} size="small" onClick={handleToday}>
                        Today
                    </Button>

                    <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />


                    <Button 
                        variant="contained" 
                        startIcon={<Add />}
                        sx={{ ml: 1 }}
                        onClick={() => setOpenDialog(true)}
                    >
                        New Appointment
                    </Button>
                </Box>
            </Paper>

            {/* Calendar Grid */}
            <CalendarContainer>
                <CalendarGrid>
                    {/* Header Row - Empty corner cell */}
                    <Box sx={{ 
                        position: "sticky", 
                        top: 0, 
                        zIndex: 20, 
                        bgcolor: "background.paper",
                        borderBottom: 1,
                        borderRight: 1,
                        borderColor: alpha(theme.palette.primary.main, 0.5),
                    }} />

                    {/* Day headers */}
                    {weekDays.map((day, index) => (
                        <Box
                            key={index}
                            sx={{
                                position: "sticky",
                                top: 0,
                                zIndex: 20,
                                bgcolor: "background.paper",
                                borderBottom: 1,
                                borderRight: 1,
                                borderColor: alpha(theme.palette.primary.dark, 0.5),
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                py: 1.5,
                                ...(day.isToday && {
                                    bgcolor: "background.paper",
                                }),
                            }}
                        >
                            <Typography 
                                variant="caption" 
                                fontWeight="bold" 
                                color={day.isToday ? "primary.main" : "text.secondary"}
                                sx={{ textTransform: "uppercase" }}
                            >
                                {day.day}
                            </Typography>
                            <Typography 
                                variant="h6" 
                                fontWeight="bold"
                                color={day.isToday ? "primary.main" : "text.primary"}
                            >
                                {day.dateNum}
                            </Typography>
                        </Box>
                    ))}

                    {/* Time Slots and Grid - 15-minute intervals */}
                    {timeSlots.map((slot, timeIndex) => {
                        const displayHour = slot.hour < 10 ? `0${slot.hour}` : slot.hour;
                        const displayMinute = slot.minute < 15 ? `0${slot.minute}` : slot.minute;
                        
                        return (
                            <React.Fragment key={`${slot.hour}-${slot.minute}`}>
                                {/* Time column */}
                                <TimeSlot sx={{ 
                                    top: 0,
                                    borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`
                                }}>
                                    <Typography variant="body2" fontWeight="medium" color="text.primary">
                                        {`${displayHour}:${displayMinute}`}
                                    </Typography>
                                </TimeSlot>
                                
                                {/* Day cells for this time slot */}
                                {weekDays.map((day, dayIndex) => {
                                    const appointmentsInSlot = getAppointmentsForTimeSlot(day.date, slot.hour, slot.minute);

                                    return (
                                        <DayCell 
                                            key={`${timeIndex}-${dayIndex}`}
                                            sx={{
                                                bgcolor: slot.minute === 0 ? alpha(theme.palette.primary.main, 0.02) : 'transparent',
                                                borderBottom: slot.minute === 45 ? `1px solid ${alpha(theme.palette.primary.main, 0.3)}` : undefined,
                                                borderRight: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`,
                                                borderColor: alpha(theme.palette.primary.dark, 0.3),
                                            }}
                                        >
                                            {appointmentsInSlot.map((apt) => (
                                                <AppointmentCard 
                                                    key={apt.id}
                                                    onClick={() => handleAppointmentClick(apt)}
                                                >
                                                    <Typography variant="caption" fontWeight="bold" noWrap sx={{ fontSize: '0.65rem' }}>
                                                        {apt.patientName}
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ mt: 'auto', fontWeight: 500, fontSize: '0.6rem' }}>
                                                        {format(new Date(apt.date), "h:mm a")}
                                                    </Typography>
                                                </AppointmentCard>
                                            ))}
                                        </DayCell>
                                    );
                                })}
                            </React.Fragment>
                        );
                    })}
                </CalendarGrid>
            </CalendarContainer>

            {/* Appointment Dialog */}
            <Dialog 
                open={openDialog} 
                onClose={handleCloseDialog}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="h6">
                            {selectedAppointment ? 'Appointment Details' : 'New Appointment'}
                        </Typography>
                        <IconButton onClick={handleCloseDialog} size="small">
                            <Close />
                        </IconButton>
                    </Box>
                </DialogTitle>
                
                <DialogContent dividers>
                    {selectedAppointment ? (
                        <Stack spacing={2}>
                            <Box>
                                <Typography variant="caption" color="text.secondary">Patient Name</Typography>
                                <Typography variant="body1" fontWeight="bold">{selectedAppointment.patientName}</Typography>
                            </Box>
                            <Box>
                                <Typography variant="caption" color="text.secondary">Date & Time</Typography>
                                <Typography variant="body1">{format(new Date(selectedAppointment.date), "MMMM d, yyyy 'at' h:mm a")}</Typography>
                            </Box>
                        </Stack>
                    ) : (
                        <Stack spacing={3}>
                            <TextField
                                fullWidth
                                label="Patient Name"
                                value={newAppointment.patientName}
                                onChange={(e) => setNewAppointment({...newAppointment, patientName: e.target.value})}
                                required
                            />

                            <TextField
                                fullWidth
                                type="date"
                                label="Date"
                                value={format(newAppointment.date, "yyyy-MM-dd")}
                                onChange={(e) => setNewAppointment({...newAppointment, date: new Date(e.target.value)})}
                                InputLabelProps={{ shrink: true }}
                            />

                            <FormControl fullWidth>
                                <InputLabel>Time</InputLabel>
                                <Select
                                    value={newAppointment.time}
                                    label="Time"
                                    onChange={(e) => setNewAppointment({...newAppointment, time: e.target.value})}
                                >
                                    {timeOptions.map((option) => (
                                        <MenuItem key={option.value} value={option.value}>
                                            {option.display}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Stack>
                    )}
                </DialogContent>

                <DialogActions>
                    {selectedAppointment ? (
                        <>
                            
                        </>
                    ) : (
                        <>
                            <Button onClick={handleCloseDialog}>Cancel</Button>
                            <Button 
                                variant="contained" 
                                onClick={handleAddAppointment}
                                disabled={!newAppointment.patientName}
                            >
                                Add Appointment
                            </Button>
                        </>
                    )}
                </DialogActions>
            </Dialog>
        </Main>
    );
}