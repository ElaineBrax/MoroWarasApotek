import React from 'react';
import { useForm } from "react-hook-form";
import { useNavigate, Link, NavLink } from 'react-router-dom';
import client from '../client';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
} from "@mui/material";

export default function firstLogin() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const navigate = useNavigate();
  const password = watch("password"); // Watch password for confirmPassword validation

  async function firstLog(data) {
    console.log("Form submitted:", data);
    try {
      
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
      let login = await client.post(`/login`,{
        data:{
          "username": data.username,
          "password": data.password
        }
      });
      if(login.status === 200){
        console.log(login.data);
        localStorage.setItem('token', login.data.token);
        localStorage.setItem('userID', login.data.user._id);
        alert(`Selamat datang, ${login.data.user.name}`);
        navigate('/');
      return
      }
      navigate('/login'); // ✅ Correct way to navigate
    } catch (error) {
      console.error(error);
      alert('Update Gagal!');
    }
  }

  return (
    <Container maxWidth="sm">
      <Paper
        elevation={3}
        sx={{ p: 4, mt: 5, borderRadius: 3, textAlign: "center" }}
      >
        <Typography variant="h4" gutterBottom>
          First Login
        </Typography>
        <Box
          component="form"
          onSubmit={handleSubmit(firstLog)}
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <TextField
            label="Name"
            fullWidth
            {...register("name", { required: "Name is required" })}
            error={!!errors.name}
            helperText={errors.name?.message}
          />
          {/* Username Field */}
          <TextField
            label="Username"
            fullWidth
            {...register("username", { required: "Username is required" })}
            error={!!errors.username}
            helperText={errors.username?.message}
          />

          {/* Email Field */}
          <TextField
            label="Email"
            type="email"
            fullWidth
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: /\S+@\S+\.\S+/,
                message: "Invalid email address",
              },
            })}
            error={!!errors.email}
            helperText={errors.email?.message}
          />

          {/* Password Field */}
          <TextField
            label="Password"
            type="password"
            fullWidth
            {...register("password", {
              required: "Password is required",
              minLength: {
                value: 1,
                message: "Password must be at least 1 characters",
              },
            })}
            error={!!errors.password}
            helperText={errors.password?.message}
          />

          {/* Confirm Password Field */}
          <TextField
            label="Confirm Password"
            type="password"
            fullWidth
            {...register("confirmPassword", {
              required: "Please confirm your password",
              validate: (value) =>
                value === password || "Passwords do not match",
            })}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword?.message}
          />

          {/* Submit Button */}
          <Button
            variant="contained"
            color="primary"
            type="submit"
            size="large"
            sx={{ mt: 2, borderRadius: 2 }}
          >
            Register
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}
