import express from "express";

import {
  getAllMovies,
  getMoviesByGenre,
  getMovieWithCast,
  deleteMovieById,
  addMovieWithCast,
  updateMovieById
} from "./controller.js";

const router = express.Router();

router.get("/movies", getAllMovies);
router.get("/movies/genre/:genre", getMoviesByGenre);
router.get("/movies/:id", getMovieWithCast);

router.post("/moviesWithCast", addMovieWithCast);
router.put("/movies/:id", updateMovieById);
router.delete("/movies/:id", deleteMovieById);


export default router;
