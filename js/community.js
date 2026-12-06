import { renderNavbar, icon } from "./navbar.js";

renderNavbar("community.html");

let discussions = [];
let selectedTopic = "all";
fetch("data/discussions.json")
    .then(response => response.json())
    .then(data => {
        discussions = data;
        filterDiscussions();
    });


function renderDiscussion(item) {
    return `
        <article class="discussion-card" data-id="${item.id}">

            <div class="discussion-header">
                <div class="discussion-author">
                    <span class="author-name">${item.author}</span>
                    <span class="discussion-time">${item.time}</span>
                </div>

                <span class="discussion-topic">${item.topic}</span>
            </div>

            <h3 class="discussion-title">${item.title}</h3>

            <p class="discussion-text">${item.content}</p>

            <div class="discussion-footer">
                <span class="discussion-likes ${item.liked ? "liked" : ""}">
                    ${icon("heart")}
                    ${item.likes} Likes
                </span>

                <span class="discussion-replies">
                    ${icon("message-circle")}
                    ${item.replies.length} Replies
                </span>
            </div>

        </article>
    `;
}

// Render all discussion cards
function renderDiscussions(items) {
    const list = document.querySelector(".discussion-list");

    list.innerHTML = items.map(item => renderDiscussion(item)).join("");
}

// Search and filter discussions
const search = document.querySelector(".discussion-search");

function filterDiscussions() {
    const value = search.querySelector("input").value.toLowerCase().trim();

    const filtered = discussions.filter(item => {
        const matchesSearch =
            item.title.toLowerCase().includes(value) ||
            item.topic.toLowerCase().includes(value);

        const matchesTopic =
            selectedTopic === "all" ||
            item.topic === selectedTopic;

        return matchesSearch && matchesTopic;
    });

    renderDiscussions(filtered);
}

search.addEventListener("input", filterDiscussions);
// Topic filter
const topicButtons = document.querySelectorAll(".topic-button");

topicButtons.forEach(button => {
    button.addEventListener("click", e => {

        selectedTopic = e.currentTarget.dataset.topic;

        topicButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        e.currentTarget.classList.add("active");

        filterDiscussions();
    });
});

function renderDiscussionModal() {
    return `
        <div class="modal-content">

            <div class="modal-header">
                <h2>Start a Discussion</h2>
                <button type="button" id="close-modal"
                        aria-label="Close dialog">&times;</button>
            </div>

            <p>Share your experiences or ask a question.</p>

            <form id="discussion-form">

                <div class="form-group">
                    <label for="post-title">Title</label>
                    <input type="text"
                           id="post-title"
                           name="title"
                           placeholder="Enter a discussion title..."
                           required>
                </div>

                <div class="form-group">
                    <label for="post-topic">Topic</label>
                    <select id="post-topic" name="topic" required>
                        <option value="">Select a topic</option>
                        <option value="Exam Stress">Exam Stress</option>
                        <option value="Bedtime Routines">Bedtime Routines</option>
                        <option value="Relaxation Tips">Relaxation Tips</option>
                        <option value="Quiet Audio">Quiet Audio</option>
                    </select>
                </div>

                <div class="form-group">
                    <label for="post-content">Content</label>
                    <textarea id="post-content"
                              name="content"
                              rows="5"
                              placeholder="Share your thoughts..."
                              required></textarea>
                </div>

                <p class="anonymous-note">
                    Your post will appear as Anonymous Student.
                </p>

                <div class="modal-actions">
                    <button type="button"
                            class="button secondary"
                            id="cancel-discussion">
                        Cancel
                    </button>

                    <button type="submit" class="button primary">
                        Post Discussion
                    </button>
                </div>

            </form>

        </div>
    `;
}

const modal = document.querySelector("#discussion-modal");

modal.innerHTML = renderDiscussionModal();

const startButton = document.querySelector("#start-discussion");
const closeButton = document.querySelector("#close-modal");
const cancelButton = document.querySelector("#cancel-discussion");

function openModal() {modal.hidden = false;}
function closeModal() {modal.hidden = true;}
startButton.addEventListener("click", openModal);
closeButton.addEventListener("click", closeModal);
cancelButton.addEventListener("click", closeModal);

const discussionForm = document.querySelector("#discussion-form");

function createDiscussion(title, topic, content) {
    return {
        id: Date.now(),
        title: title,
        content: content,
        topic: topic,
        author: "Anonymous Student",
        time: "Just now",
        likes: 0,
        liked: false,
        replies: []
    };
}

function handleDiscussionSubmit(e) {
    e.preventDefault();
    const formData = new FormData(discussionForm);
    const title = formData.get("title");
    const topic = formData.get("topic");
    const content = formData.get("content");

    const newDiscussion = createDiscussion(title, topic, content);
    discussions.unshift(newDiscussion);

    filterDiscussions();
    discussionForm.reset();
    closeModal();
}


discussionForm.addEventListener("submit", handleDiscussionSubmit);


// Discussion Detail View

const mainView = document.querySelector("#community-main-view");
const detailView = document.querySelector("#discussion-detail-view");
const discussionList = document.querySelector(".discussion-list");

let currentDiscussion = null;

function renderDiscussionDetails(item) {
    return `
        <button type="button"
                class="back-button"
                id="back-to-community">
            &larr; Back to Community
        </button>

        <article class="discussion-detail">

            <div class="discussion-header">
                <div class="discussion-author">
                    <span class="author-name">
                        ${item.author}
                    </span>
                    <span class="discussion-time">
                        ${item.time}
                    </span>
                </div>

                <span class="discussion-topic">
                    ${item.topic}
                </span>
            </div>

            <h2 class="detail-title">
                ${item.title}
            </h2>
            <div class="message-content">
                <span class="message-icon">${icon("bulb")}</span>
                <p class="detail-content">${item.content}</p>
            </div>

            <div class="discussion-footer">
                <button type="button" id="like-button">
                    ${icon("heart")}
                    <span id="like-count">${item.likes} Likes</span>
                </button>

                <span class="discussion-replies">
                    ${icon("message-circle")}
                    <span id="reply-count">${item.replies.length} Replies</span>
                </span>
            </div>

        </article>

        <section class="replies-section">

            <h2 id="replies-heading">
                Replies (${item.replies.length})
            </h2>

            <div class="reply-list"></div>

        </section>

        <section class="reply-form-section">

            <h2>Leave a Reply</h2>

            <form id="reply-form">

                <textarea
                    id="reply-content"
                    name="content"
                    rows="4"
                    placeholder="Share your thoughts..."
                    aria-label="Reply content"
                    required></textarea>

                <p class="anonymous-note">
                    Your reply will appear as Anonymous Student.
                </p>

                <button type="submit" class="button primary">
                    Post Reply
                </button>

            </form>

        </section>
    `;
}

function renderReply(reply) {
    return `
        <article class="reply-card">

            <div class="reply-header">
                <div class="discussion-author">
                    <span class="author-name">
                        ${reply.author}
                    </span>

                    <span class="discussion-time">
                        ${reply.time}
                    </span>
                </div>
            </div>
            <div class="message-content">
                <span class="message-icon">${icon("bulb")}</span>
                <p class="reply-text">${reply.content}</p>
            </div>
        </article>
    `;
}

function renderReplies(replies) {
    const replyList = document.querySelector(".reply-list");
    replyList.innerHTML = replies.map(reply => renderReply(reply)).join("");
}

function openDiscussion(id) {
    currentDiscussion = discussions.find(item => item.id === id);

    mainView.hidden = true;
    detailView.hidden = false;

    detailView.innerHTML = renderDiscussionDetails(currentDiscussion);
    updateLikeButton();
    renderReplies(currentDiscussion.replies);

}

// Discussion Click Event

discussionList.addEventListener("click", e => {
    const card = e.target.closest(".discussion-card");

    const id = Number(card.dataset.id);

    openDiscussion(id);
});


function createReply(content) {
    return {
        id: Date.now(),
        author: "Anonymous Student",
        content: content,
        time: "Just now"
    };
}
// Handle Reply Submission
function handleReplySubmit(e) {
    e.preventDefault();

    const replyForm = document.querySelector("#reply-form");

    const formData = new FormData(replyForm);
    const content = formData.get("content");
    const newReply = createReply(content);

    currentDiscussion.replies.push(newReply);
    renderReplies(currentDiscussion.replies);
    updateReplyCount();
    replyForm.reset();
}

function updateReplyCount() {
    const count = currentDiscussion.replies.length;

    document.querySelector("#reply-count").textContent =
        `${count} Replies`;

    document.querySelector("#replies-heading").textContent =
        `Replies (${count})`;
}

function toggleLike() {
    if (currentDiscussion.liked) {
        currentDiscussion.likes--;
        currentDiscussion.liked = false;
    } else {
        currentDiscussion.likes++;
        currentDiscussion.liked = true;
    }

    updateLikeButton();
}

function updateLikeButton() {
    const likeButton = document.querySelector("#like-button");
    const likeCount = document.querySelector("#like-count");

    likeCount.textContent = `${currentDiscussion.likes} Likes`;

    likeButton.classList.toggle("liked", currentDiscussion.liked);
}

detailView.addEventListener("submit", e => {
    if (e.target.id === "reply-form") {
        handleReplySubmit(e);
    }
});

// Back to Community
function closeDiscussion() {
    detailView.hidden = true;
    mainView.hidden = false;
    currentDiscussion = null;
    filterDiscussions();
}
// Back Button Event
detailView.addEventListener("click", e => {
    const backButton = e.target.closest("#back-to-community");
    const likeButton = e.target.closest("#like-button");

    if (backButton) {
        closeDiscussion();
    }

    if (likeButton) {
        toggleLike();
    }
});