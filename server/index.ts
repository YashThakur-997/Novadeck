const express = require('express');
import { Request, Response } from 'express';

const app = express();
const dotenv = require('dotenv');
dotenv.config();

const PORT = process.env.PORT;

app.use(express.json());

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.listen(PORT, () => {
  console.log(`Server is running`);
});