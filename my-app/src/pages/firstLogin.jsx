import React, { useState } from "react";
import {
  Box,
  Button,
  Container,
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
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import client from "../client";

export default function FirstLogin() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const password = watch("password");

  async function firstLog(data) {
    try {
      setLoading(true);

      let response = await client.post(`/firstLogin`, {
        data: {
          id: localStorage.getItem("userID"),
          username: data.username,
          name: data.name,
          email: data.email,
          password: data.password,
        },
      });
      alert("Update Berhasil!");
      localStorage.clear();

      let login = await client.post(`/login`, {
        data: {
          username: data.username,
          password: data.password,
        },
      });

      if (login.status === 200) {
        localStorage.setItem("token", login.data.token);
        alert(`Selamat datang, ${login.data.user.name}`);
        navigate("/");
        return;
      }

      navigate("/login");
    } catch (error) {
      console.error(error);
      alert("Update Gagal!");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f6f6f8",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Container
        maxWidth="md"
        sx={{
          flex: 1,
          py: 3,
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
                fontSize: { xs: "1.8rem", lg: "2.3rem" },
              }}
            >
              Set Up Your Account
            </Typography>
            <Typography
              color="text.secondary"
              sx={{
                fontSize: { xs: "0.9rem", lg: "1rem" },
              }}
            >
              Please update your details to secure your account.
            </Typography>
          </Box>

          <form onSubmit={handleSubmit(firstLog)}>
            <Grid container spacing={3}>
              <Grid size={{xs:12, md:6}}>
                <TextField
                  label="Full Name"
                  placeholder="Enter your full name"
                  fullWidth
                  InputLabelProps={{
                    sx: { fontSize: { xs: "0.8rem", lg: "1rem" } },
                  }}
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      backgroundColor: "#f9fafc",
                      height: 56,
                      fontSize: { xs: "0.8rem", lg: "1rem" },
                    },
                  }}
                  {...register("name", { required: "Name is required" })}
                  error={!!errors.name}
                  helperText={errors.name?.message}
                  FormHelperTextProps={{
                    sx: { fontSize: { xs: "0.7rem", lg: "0.9rem" } },
                  }}
                />
              </Grid>

              <Grid size={{xs:12, md:6}}>
                <TextField
                  label="Username"
                  placeholder="Choose a username"
                  fullWidth
                  InputLabelProps={{
                    sx: { fontSize: { xs: "0.8rem", lg: "1rem" } },
                  }}
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      backgroundColor: "#f9fafc",
                      height: 56,
                      fontSize: { xs: "0.8rem", lg: "1rem" },
                    },
                  }}
                  {...register("username", {
                    required: "Username is required",
                  })}
                  error={!!errors.username}
                  helperText={errors.username?.message}
                  FormHelperTextProps={{
                    sx: { fontSize: { xs: "0.7rem", lg: "0.9rem" } },
                  }}
                />
              </Grid>

              <Grid size={{xs:12}}>
                <TextField
                  label="Email Address"
                  placeholder="Enter your email address"
                  type="email"
                  fullWidth
                  InputLabelProps={{
                    sx: { fontSize: { xs: "0.8rem", lg: "1rem" } },
                  }}
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      backgroundColor: "#f9fafc",
                      height: 56,
                      fontSize: { xs: "0.8rem", lg: "1rem" },
                    },
                  }}
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /\S+@\S+\.\S+/,
                      message: "Invalid email address",
                    },
                  })}
                  error={!!errors.email}
                  helperText={errors.email?.message}
                  FormHelperTextProps={{
                    sx: { fontSize: { xs: "0.7rem", lg: "0.9rem" } },
                  }}
                />
              </Grid>

              <Grid size={{xs:12}}>
                <TextField
                  label="Create Password"
                  placeholder="Enter a new password"
                  fullWidth
                  type={showPassword ? "text" : "password"}
                  InputLabelProps={{
                    sx: { fontSize: { xs: "0.8rem", lg: "1rem" } },
                  }}
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      backgroundColor: "#f9fafc",
                      height: 56,
                      fontSize: { xs: "0.8rem", lg: "1rem" },
                    },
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
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 8,
                      message: "Password must be at least 8 characters",
                    },
                  })}
                  error={!!errors.password}
                  helperText={
                    errors.password?.message ||
                    "Minimum 8 characters, with a number and a special character."
                  }
                  FormHelperTextProps={{
                    sx: { fontSize: { xs: "0.7rem", lg: "0.9rem" } },
                  }}
                />
              </Grid>

              <Grid size={{xs:12}}>
                <TextField
                  label="Confirm New Password"
                  placeholder="Confirm your new password"
                  fullWidth
                  type={showConfirm ? "text" : "password"}
                  InputLabelProps={{
                    sx: { fontSize: { xs: "0.8rem", lg: "1rem" } },
                  }}
                  InputProps={{
                    sx: {
                      borderRadius: 2,
                      backgroundColor: "#f9fafc",
                      height: 56,
                      fontSize: { xs: "0.8rem", lg: "1rem" },
                    },
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowConfirm(!showConfirm)}
                          edge="end"
                        >
                          {showConfirm ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  {...register("confirmPassword", {
                    required: "Please confirm your password",
                    validate: (value) =>
                      value === password || "Passwords do not match",
                  })}
                  error={!!errors.confirmPassword}
                  helperText={errors.confirmPassword?.message}
                  FormHelperTextProps={{
                    sx: { fontSize: { xs: "0.7rem", lg: "0.9rem" } },
                  }}
                />

                {errors.confirmPassword && (
                  <Box
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    color="error.main"
                    mt={0.5}
                  >
                    <ErrorOutline fontSize="small" />
                    <Typography
                      variant="body2"
                      sx={{ fontSize: { xs: "0.7rem", lg: "0.9rem" } }}
                    >
                      {errors.confirmPassword.message}
                    </Typography>
                  </Box>
                )}
              </Grid>

              <Grid size={{xs:12}}>
                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  type="submit"
                  disabled={loading}
                  sx={{
                    bgcolor: "#135bec",
                    fontWeight: "bold",
                    textTransform: "none",
                    borderRadius: 2,
                    height: 56,
                    fontSize: { xs: "0.8rem", lg: "1rem" },
                    "&:hover": { bgcolor: "#1a4fce" },
                  }}
                >
                  {loading ? "Saving..." : "Save Changes"}
                </Button>
              </Grid>
            </Grid>
          </form>
        </Paper>
      </Container>
    </Box>
  );
}
