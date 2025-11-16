import React, { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Paper,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { Visibility, VisibilityOff, Lock, Person } from "@mui/icons-material";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import client from "../client";

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);

  const theme = useTheme();
  const isLargeScreen = useMediaQuery(theme.breakpoints.up("lg"));

  async function signIn(data) {
    try {
      setLoading(true);
      const login = await client.post(`/login`, {
        data: {
          username: data.username,
          password: data.password,
        },
      });

      if (login.status === 200) {
        console.log(login.data);
        if (!login.data.token) {
          navigate("/firstLogin");
          localStorage.setItem("userID", login.data.userID);
        } else {
          localStorage.setItem("token", login.data.token);
          alert(`Selamat datang, ${login.data.user.name}`);
          navigate("/");
        }
      }
    } catch (error) {
      console.error(error);
      alert("Username atau Password salah");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: { xs: "column", lg: "row" },
      }}
    >
      {/* Left Section - Hidden under 1200px */}
      {isLargeScreen && (
        <Box
          sx={{
            flex: 1,
            backgroundColor: "primary.main",
            color: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            backgroundSize: "cover",
            backgroundPosition: "center",
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 0,
              bgcolor: "rgba(0,0,0,0.6)",
            },
          }}
        >
          <Box sx={{ textAlign: "center", zIndex: 1, p: 4 }}>
            <Box
              display="flex"
              alignItems="center"
              justifyContent="center"
              gap={1}
              mb={2}
              sx={{
                typography: {
                  xs: "h6",
                  sm: "h5",
                  md: "h4",
                  lg: "h3",
                },
              }}
            >
              <Lock fontSize="large" />
              <Typography
                variant="h3"
                fontWeight="bold"
                sx={{
                  fontSize: {
                    xs: "1.5rem",
                    sm: "1.75rem",
                    md: "2rem",
                    lg: "2.5rem",
                  },
                }}
              >
                Apotek Moro Waras
              </Typography>
            </Box>
            <Typography
              variant="h6"
              sx={{
                fontSize: {
                  xs: "1rem",
                  sm: "1.1rem",
                  md: "1.25rem",
                  lg: "1.5rem",
                },
              }}
            >
              Your Trusted Partner in Health
            </Typography>
          </Box>
        </Box>
      )}

      {/* Right Section */}
      <Box
        sx={{
          flex: 1,
          backgroundColor: "#F4F7F9",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 3, sm: 5, md: 8 },
        }}
      >
        <Paper
          elevation={4}
          sx={{
            width: "100%",
            maxWidth: 400,
            p: { xs: 3, sm: 4 },
            borderRadius: 3,
            backgroundColor: "background.paper",
          }}
        >
          <Typography
            variant="h4"
            fontWeight="bold"
            gutterBottom
            sx={{
              fontSize: {
                xs: "1.75rem",
                sm: "2rem",
                md: "2.25rem",
              },
            }}
          >
            Welcome Back
          </Typography>
          <Typography
            color="text.secondary"
            mb={4}
            sx={{
              fontSize: {
                xs: "0.9rem",
                sm: "1rem",
                md: "1.05rem",
              },
            }}
          >
            Please enter your credentials to access your account.
          </Typography>

          <form onSubmit={handleSubmit(signIn)}>
            {/* Username */}
            <TextField
              label="Username"
              placeholder="Enter your username"
              fullWidth
              variant="outlined"
              margin="normal"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person color="action" />
                  </InputAdornment>
                ),
              }}
              {...register("username", {
                required: { value: true, message: "Username wajib diisi!" },
              })}
              error={!!errors.username}
              helperText={errors.username?.message}
              sx={{
                "& .MuiInputBase-input": {
                  fontSize: {
                    xs: "0.9rem",
                    sm: "1rem",
                  },
                },
              }}
            />

            {/* Password */}
            <TextField
              label="Password"
              placeholder="Enter your password"
              fullWidth
              variant="outlined"
              margin="normal"
              type={showPassword ? "text" : "password"}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      edge="end"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              {...register("password", {
                required: { value: true, message: "Password wajib diisi!" },
              })}
              error={!!errors.password}
              helperText={errors.password?.message}
              sx={{
                "& .MuiInputBase-input": {
                  fontSize: {
                    xs: "0.9rem",
                    sm: "1rem",
                  },
                },
              }}
            />

            <Box
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              mt={1}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    color="primary"
                  />
                }
                label="Remember Me"
                sx={{
                  "& .MuiFormControlLabel-label": {
                    fontSize: {
                      xs: "0.85rem",
                      sm: "0.95rem",
                    },
                  },
                }}
              />
              <Typography
                variant="body2"
                color="primary"
                sx={{
                  cursor: "pointer",
                  fontSize: {
                    xs: "0.85rem",
                    sm: "0.95rem",
                  },
                }}
              >
                Forgot Password?
              </Typography>
            </Box>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              sx={{
                mt: 3,
                py: 1.5,
                backgroundColor: "primary.main",
                fontWeight: "bold",
                fontSize: {
                  xs: "0.9rem",
                  sm: "1rem",
                },
              }}
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </Paper>
      </Box>
    </Box>
  );
}
