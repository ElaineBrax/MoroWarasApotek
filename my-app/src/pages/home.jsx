// src/pages/Home.jsx
import React, { useEffect, useState } from "react";
import { Container, Box, Button, Typography, Grid, Paper } from "@mui/material";
import { useNavigate } from "react-router-dom";
import Navbar from "./navbar";
import client from '../client';

export default function Home() {
    const navigate = useNavigate();
    const [menus, setMenus] = useState([]);

    // Simulated logged-in user (you'd normally get this from state or API)
    const user = localStorage.getItem("user");  
    console.log(user);

    // Handle logout
    const handleLogout = () => {
        localStorage.clear();
        navigate("/login");
    };

    // Example menu items
    useEffect(() => {
        if(!user){
            navigate("/login");
        }else{
            const fetchMenus = async () => {
                try {

                    const response = await client.get("/getMenu?token=" + localStorage.getItem("token")+'&role='+JSON.parse(user).role);
                    // Example response: [{ label: "Users", path: "/users" }, ...]
                    console.log(response.data.menuUser);
                    setMenus(response.data.menuUser);
                } catch (err) {
                    console.error("Error fetching menus:", err);
                    setError("Failed to load menus. Please try again later.");
                }
            };

            fetchMenus();
        }
    }, []);

    return (
        <>
            <Navbar name={name} onLogout={handleLogout} />

            <Container maxWidth="md" sx={{ mt: 5 }}>
                <Typography variant="h5" gutterBottom textAlign="center">
                Welcome, {JSON.parse(user).name}!
                </Typography>

                <Paper elevation={3} sx={{ p: 4, borderRadius: 3, mt: 3 }}>
                <Typography variant="h6" gutterBottom textAlign="center">
                    Menu
                </Typography>

                {/* Menu Buttons */}
                <Grid container spacing={3} justifyContent="center" sx={{ mt: 1 }}>
                    {menus.map((menu, index) => (
                    <Grid item xs={12} sm={6} md={4} key={index}>
                        <Button
                        variant="contained"
                        color="primary"
                        fullWidth
                        sx={{
                            p: 2,
                            borderRadius: 3,
                            textTransform: "none",
                            fontSize: "1rem",
                        }}
                        onClick={() => navigate(menu.replaceAll(" ", ""))}
                        >
                        {menu}
                        </Button>
                    </Grid>
                    ))}
                </Grid>
                </Paper>
            </Container>
        </>
    );
}
