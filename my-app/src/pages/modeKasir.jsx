import React, { useEffect, useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  ErrorOutline,
} from "@mui/icons-material";
import { debounce } from "lodash";
import client from "../client";
import { useNavigate } from "react-router-dom";

export default function ModeKasir() {
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [usersOptions, setUsersOptions] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [password, setPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false);
    const [openAddModal, setOpenAddModal] = useState(false);
    const token = localStorage.getItem("token");
    const navigate = useNavigate();

    const [form, setForm] = useState({
        kodeShift: "",
        penanggungjawab: "",
        roles: "",
        apotek: "",
    });
  
    const handleEnter = async () => {
        try {
            if (!password) {
                alert("Please enter password");
                return;
            }

            const res = await client.post("/verifyShiftPassword", {
                token: token,
                password: password,
                form
            });
            console.log(res.data.success)

            if (res.data.success == true) {
                setOpenAddModal(false);
                sessionStorage.setItem('currentShiftId', res.data.shiftId);
                navigate("/POS"); // change to your route
            } else {
                alert("Wrong password");
            }

        } catch (err) {
            alert("Wrong password");
        }
    };

  const searchUsers = useMemo(
    () =>
      debounce(async (searchText) => {
        if (!searchText) return;

        try {
          setLoadingUsers(true);

          const res = await client.get(
            `/getUserSearch?q=${searchText}`
          );

          const newUsers = res.data.users || [];

          setUsersOptions((prev) => {
            const existing = prev || [];

            const merged = [
              ...existing,
              ...newUsers.filter(
                (newItem) =>
                  !existing.some(
                    (oldItem) => oldItem._id === newItem._id
                  )
              ),
            ];

            return merged;
          });
        } catch (err) {
          console.error(err);
        } finally {
          setLoadingUsers(false);
        }
      }, 500),
    []
  );

  // ===============================
  // 🧠 Handle User Selection
  // ===============================
  const handleUserChange = (event, newValue) => {
    setSelectedUser(newValue);

    if (newValue) {
      setForm((prev) => ({
        ...prev,
        penanggungjawab: newValue._id,
        roles: newValue.roleName || "",
        apotek: newValue.apotekName || "",
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        penanggungjawab: "",
        roles: "",
        apotek: "",
      }));
    }
  };

  return (
    <Box component="main"
        sx={{
            p: {lg: 5, xs: 2},
            bgcolor: "background.default",

        }}
    >
        <Container
            maxWidth="md"
            sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            }}
        >
            <Paper
            elevation={0}
            sx={{
                width: "100%",
                maxWidth: 700,
                bgcolor: "white",
                borderRadius: 3,
                border: "1px solid #e0e0e0",
                p: { xs: 3, md: 6 },
                boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
            }}
            >
            {/* Title */}
            <Box textAlign="center" mb={5}>
                <Typography
                variant="h4"
                fontWeight={900}
                sx={{
                    color: "#0d121b",
                    mb: 1,
                }}
                >
                Set Up Shift
                </Typography>

                <Typography color="text.secondary">
                Select user to start shift.
                </Typography>
            </Box>

            <Grid container spacing={3}>
                {/* Kode Shift */}
                <Grid item size={12}>
                <TextField
                    label="Kode Shift"
                    fullWidth
                    value={form.kodeShift}
                    onChange={(e) =>
                    setForm((prev) => ({
                        ...prev,
                        kodeShift: e.target.value,
                    }))
                    }
                />
                </Grid>

                {/* User Autocomplete */}
                <Grid item size={12}>
                <Autocomplete
                    fullWidth
                    options={usersOptions}
                    loading={loadingUsers}
                    value={selectedUser}
                    getOptionLabel={(option) => option?.name || ""}
                    onInputChange={(event, newInputValue) => {
                    searchUsers(newInputValue);
                    }}
                    onChange={handleUserChange}
                    renderInput={(params) => (
                    <TextField
                        {...params}
                        label="Penanggung Jawab"
                        InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                            <>
                            {loadingUsers ? (
                                <CircularProgress size={20} />
                            ) : null}
                            {params.InputProps.endAdornment}
                            </>
                        ),
                        }}
                    />
                    )}
                />
                </Grid>

                {/* Role */}
                <Grid item size={6}>
                <TextField
                    label="Role"
                    fullWidth
                    disabled
                    value={form.roles}
                />
                </Grid>

                {/* Apotek */}
                <Grid item size={6}>
                <TextField
                    label="Apotek"
                    fullWidth
                    disabled
                    value={form.apotek}
                />
                </Grid>
                <Grid item size = {12}>
                    <Button
                        variant="contained"
                        fullWidth
                        onClick={() => {
                            if (!selectedUser) return alert("Select user first");
                            setOpenAddModal(true);
                        }}
                    >
                        Enter
                    </Button>
                </Grid>
            </Grid>
            </Paper>
            <Dialog open={openAddModal} onClose={() => setOpenAddModal(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Masukkan Password</DialogTitle>
        
                <DialogContent dividers>
                    <Grid container spacing={3}>
                        <Grid size={12}>
                            <TextField
                                label="Password"
                                fullWidth
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                InputProps={{
                                    endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton
                                        onClick={() => setShowPassword(!showPassword)}
                                        edge="end"
                                        >
                                        {showPassword ? <VisibilityOff /> : <Visibility />}
                                        </IconButton>
                                    </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <Button
                                fullWidth
                                onClick={() => {
                                setOpenAddModal(false);
                                setPassword("");
                                }}
                            >
                                Cancel
                            </Button>
                        </Grid>

                        <Grid item xs={6}>
                            <Button
                                variant="contained"
                                fullWidth
                                onClick={handleEnter}
                            >
                                Enter
                            </Button>
                        </Grid>
                    </Grid>
                    
                </DialogContent>
    
            </Dialog>
        </Container>
    </Box>

  );
}