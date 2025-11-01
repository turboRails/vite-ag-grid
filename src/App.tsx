import React from "react";
import { Container, Box } from "@mui/material";
import InstrumentsList from "./components/InstrumentsList";

const App: React.FC = () => {
  return (
    <Container maxWidth="md">
      <Box my={4}>
        <InstrumentsList />
      </Box>
    </Container>
  );
};

export default App;
