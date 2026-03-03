import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Paper,
  TextField,
  IconButton,
  Button,
  Grid,
  Box,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import client from "../client";

export default function ManageUnits({ onCancel }) {
  const [units, setUnits] = useState([]);

  useEffect(() => {
    fetchUnits();
  }, []);

  const fetchUnits = async () => {
    const res = await client.get("/getSatuan");
    setUnits(res.data.satuan || []);
  };

  const handleChange = (index, value) => {
    const updated = [...units];
    updated[index].name = value;
    setUnits(updated);
  };

  const handleAdd = () => {
    setUnits([...units, { name: "" }]);
  };

  const handleDelete = (index) => {
    const updated = units.filter((_, i) => i !== index);
    setUnits(updated);
  };

  const handleSave = async () => {
    try {
      await client.post("/syncSatuan", {
        units: units,
      });

      alert("Units synced successfully");
      onCancel();
    } catch (err) {
      console.error(err);
      alert("Failed to save units");
    }
  };

  return (
    <Container maxWidth="sm">
      <Box display="flex" justifyContent="flex-end" mb={2}>
        <IconButton color="success" onClick={handleAdd}>
          <AddIcon /> 
        </IconButton>
      </Box>

      {units.map((unit, index) => (
        <Paper key={unit._id || index} sx={{ p: 2, mb: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item size={10}>
              <TextField
                fullWidth
                label="Unit Name"
                value={unit.name}
                onChange={(e) =>
                  handleChange(index, e.target.value)
                }
              />
            </Grid>
            <Grid item size={2} sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
              <IconButton
                color="error"
                onClick={() => handleDelete(index)}
              >
                <DeleteIcon />
              </IconButton>
            </Grid>
          </Grid>
        </Paper>
      ))}

      <Button
        variant="contained"
        fullWidth
        onClick={handleSave}
      >
        Save All Changes
      </Button>
      <Button
        type="button"
          variant="outlined"
          color="error"
          fullWidth
          onClick={onCancel}
          sx={{ mt: 2 }}
      >
          Cancel
      </Button>
    </Container>
  );
}