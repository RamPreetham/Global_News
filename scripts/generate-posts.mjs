import { generateAndPersistPosts } from "../lib/generatePosts.mjs";

generateAndPersistPosts()
  .then((result) => {
    console.log(`Generated ${result.posts.length} posts at ${result.generatedAt}`);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
