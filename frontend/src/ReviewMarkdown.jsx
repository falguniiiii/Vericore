import Markdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

function ReviewMarkdown({ content }) {
  return (
    <Markdown rehypePlugins={[rehypeHighlight]}>
      {content}
    </Markdown>
  );
}

export default ReviewMarkdown;