import app from './app';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`[GrowEasy CRM Backend] Server listening on port ${PORT}`);
});
