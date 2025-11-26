import db from "./db/connect.js";


export const getAllMovies = (req, res) => {
  db.query("SELECT * FROM movies", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};

export const getMoviesByGenre = (req, res) => {
  const { genre } = req.params;
  db.query("SELECT * FROM movies WHERE genre = ?", [genre], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};

export const getMovieWithCast = (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT m.title, m.genre, m.release_year, m.rating, c.actor_name
    FROM movies m
    JOIN movie_cast mc ON m.id = mc.movie_id
    JOIN casts c ON c.id = mc.cast_id
    WHERE m.id = ?`;

  db.query(sql, [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });

    if (results.length === 0) {
      return res.status(404).json({ message: "Movie not found" });
    }

    // Format response
    const movie = {
      title: results[0].title,
      genre: results[0].genre,
      release_year: results[0].release_year,
      rating: results[0].rating,
      cast: results.map(r => r.actor_name)
    };

    res.json(movie);
  });
};

export const addMovieWithCast = (req, res) => {
  const { title, genre, release_year, rating, casts } = req.body;
  // casts is an array of actor names
  if (!title || !genre || !release_year || !rating || !casts?.length) {
    return res.status(400).json({ message: "All fields including casts are required!" });
  }

  // Step 1: Insert movie
  const sqlMovie = "INSERT INTO movies (title, genre, release_year, rating) VALUES (?, ?, ?, ?)";
  db.query(sqlMovie, [title, genre, release_year, rating], (err, movieResult) => {
    if (err) return res.status(500).json({ error: err.message });

    const movieId = movieResult.insertId;

    // Step 2: Insert casts if they don't exist already & link them
    const castPromises = casts.map(actor_name => {
      return new Promise((resolve, reject) => {
        // Check if actor already exists
        const sqlCheck = "SELECT id FROM casts WHERE actor_name = ?";
        db.query(sqlCheck, [actor_name], (err, results) => {
          if (err) return reject(err);

          if (results.length > 0) {
            // Actor exists, link to movie
            const castId = results[0].id;
            db.query("INSERT INTO movie_cast (movie_id, cast_id) VALUES (?, ?)", [movieId, castId], (err) => {
              if (err) return reject(err);
              resolve();
            });
          } else {
            // Actor doesn't exist, insert and link
            db.query("INSERT INTO casts (actor_name) VALUES (?)", [actor_name], (err, castResult) => {
              if (err) return reject(err);
              const castId = castResult.insertId;
              db.query("INSERT INTO movie_cast (movie_id, cast_id) VALUES (?, ?)", [movieId, castId], (err) => {
                if (err) return reject(err);
                resolve();
              });
            });
          }
        });
      });
    });

    // Wait for all casts to be processed
    Promise.all(castPromises)
      .then(() => {
        res.status(201).json({ message: " Movie and casts added successfully!", movieId });
      })
      .catch(err => res.status(500).json({ error: err.message }));
  });
};


export const updateMovieById = (req, res) => {
  const { id } = req.params;
  const { title, genre, release_year, rating, casts } = req.body;

  if (!title || !genre || !release_year || !rating || !casts?.length) {
    return res.status(400).json({ message: "All fields including casts are required!" });
  }

  // Step 1: Update movie details
  const sqlUpdateMovie = `
    UPDATE movies 
    SET title = ?, genre = ?, release_year = ?, rating = ? 
    WHERE id = ?
  `;

  db.query(sqlUpdateMovie, [title, genre, release_year, rating, id], (err) => {
    if (err) return res.status(500).json({ error: err.message });

    // Step 2: Clear existing cast links for this movie
    const sqlDeleteLinks = "DELETE FROM movie_cast WHERE movie_id = ?";

    db.query(sqlDeleteLinks, [id], (err) => {
      if (err) return res.status(500).json({ error: err.message });

      // Step 3: Process and re-add casts
      const castPromises = casts.map(actor_name => {
        return new Promise((resolve, reject) => {
          // Check if actor already exists
          const sqlCheck = "SELECT id FROM casts WHERE actor_name = ?";
          db.query(sqlCheck, [actor_name], (err, results) => {
            if (err) return reject(err);

            if (results.length > 0) {
              // Actor exists -> link
              const castId = results[0].id;
              db.query(
                "INSERT INTO movie_cast (movie_id, cast_id) VALUES (?, ?)",
                [id, castId],
                (err) => err ? reject(err) : resolve()
              );
            } else {
              // Insert new actor
              db.query(
                "INSERT INTO casts (actor_name) VALUES (?)",
                [actor_name],
                (err, castResult) => {
                  if (err) return reject(err);

                  const newCastId = castResult.insertId;

                  // Link new actor
                  db.query(
                    "INSERT INTO movie_cast (movie_id, cast_id) VALUES (?, ?)",
                    [id, newCastId],
                    (err) => err ? reject(err) : resolve()
                  );
                }
              );
            }
          });
        });
      });

      // Wait for all cast insertions
      Promise.all(castPromises)
        .then(() => {
          res.json({ message: " Movie updated successfully!" });
        })
        .catch(err => res.status(500).json({ error: err.message }));
    });
  });
};

export const deleteMovieById = (req, res) => {
  const { id } = req.params;

  // Step 1: Delete cast links
  const sqlDeleteLinks = "DELETE FROM movie_cast WHERE movie_id = ?";

  db.query(sqlDeleteLinks, [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });

    // Step 2: Delete the movie
    const sqlDeleteMovie = "DELETE FROM movies WHERE id = ?";

    db.query(sqlDeleteMovie, [id], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Movie not found" });
      }

      res.json({ message: "Movie deleted successfully!" });
    });
  });
};
