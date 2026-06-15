"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

type Plant = {
  id: string;
  user_id: string;
  name: string;
  species: string | null;
  watering_cycle: number;
  last_watered: string;
  memo: string | null;
  image: string | null;
  created_at?: string;
};

type CommunityPost = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  image: string | null;
  created_at?: string;
};

type PostLike = {
  id: string;
  post_id: string;
  user_id: string;
  created_at?: string;
};

type PostComment = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at?: string;
};

type Notification = {
  id: string;
  receiver_id: string;
  sender_id: string;
  post_id: string;
  type: "like" | "comment";
  message: string;
  is_read: boolean;
  created_at?: string;
};

type Page =
  | "home"
  | "login"
  | "register"
  | "plants"
  | "calendar"
  | "community"
  | "settings";

type Language = "ko" | "en";
type Theme = "light" | "dark";
type CommunityTab = "home" | "notifications" | "mine" | "upload" | "detail";

type AppUser = {
  id: string;
  email?: string | null;
};

const toDateString = (date: Date) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().split("T")[0];
};

export default function Home() {
  const today = new Date();
  const todayStr = toDateString(today);

  const [page, setPage] = useState<Page>("home");
  const [plants, setPlants] = useState<Plant[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [likes, setLikes] = useState<PostLike[]>([]);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [language, setLanguage] = useState<Language>("ko");
  const [theme, setTheme] = useState<Theme>("light");

  const [user, setUser] = useState<AppUser | null>(null);
  const [authMessage, setAuthMessage] = useState("");

  const [editingPlantId, setEditingPlantId] = useState<string | null>(null);

  const [calendarDate, setCalendarDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const [form, setForm] = useState({
    name: "",
    species: "",
    watering_cycle: "7",
    last_watered: todayStr,
    memo: "",
    image: "",
  });

  const [postForm, setPostForm] = useState({
    title: "",
    content: "",
    image: "",
  });

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [communityTab, setCommunityTab] = useState<CommunityTab>("home");

  const text = {
    ko: {
      myPlants: "내 식물",
      calendar: "캘린더",
      community: "커뮤니티",
      settings: "설정",
      title: "내 반려식물 🌱",
      calendarTitle: "물주기 캘린더",
      empty: "아직 등록된 식물이 없어요 🌿",
      add: "+ 식물 등록",
      wateringCycle: "💧 물주기 주기",
      lastWatered: "마지막 물주기",
      species: "🌿 종류",
      viewCalendar: "📅 캘린더 보기",
    },
    en: {
      myPlants: "My Plants",
      calendar: "Calendar",
      community: "Community",
      settings: "Settings",
      title: "My Plants 🌱",
      calendarTitle: "Watering Calendar",
      empty: "No plants registered yet 🌿",
      add: "+ Add Plant",
      wateringCycle: "💧 Watering Cycle",
      lastWatered: "Last Watered",
      species: "🌿 Species",
      viewCalendar: "📅 View Calendar",
    },
  }[language];

  const fetchPlants = async (userId: string) => {
    const { data, error } = await supabase
      .from("plants")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    setPlants(data || []);
    setSelectedPlantId(data?.[0]?.id ?? null);
  };

  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from("community_posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    setPosts(data || []);
  };

  const fetchLikes = async () => {
    const { data, error } = await supabase.from("post_likes").select("*");

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    setLikes(data || []);
  };

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from("post_comments")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    setComments(data || []);
  };

  const fetchNotifications = async (userId: string) => {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("receiver_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    setNotifications(data || []);
  };

  useEffect(() => {
    const savedLanguage = localStorage.getItem("language") as Language | null;
    const savedTheme = localStorage.getItem("theme") as Theme | null;

    if (savedLanguage) setLanguage(savedLanguage);
    if (savedTheme) setTheme(savedTheme);

    fetchPosts();
    fetchLikes();
    fetchComments();
  }, []);

  useEffect(() => {
    localStorage.setItem("language", language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const syncUser = async () => {
      const params = new URLSearchParams(window.location.search);
      const authError = params.get("auth_error");

      if (authError) {
        setAuthMessage("네이버 로그인에 실패했습니다. 다시 시도해주세요.");
        window.history.replaceState({}, "", window.location.pathname);
      }

      const naverResponse = await fetch("/api/auth/naver/me");
      const { user: naverUser } = (await naverResponse.json()) as {
        user: AppUser | null;
      };

      if (naverUser) {
        setUser(naverUser);
        await fetchPlants(naverUser.id);
        await fetchNotifications(naverUser.id);
      } else {
        const { data } = await supabase.auth.getUser();
        setUser(data.user);

        if (data.user) {
          await fetchPlants(data.user.id);
          await fetchNotifications(data.user.id);
        } else {
          setPlants([]);
          setSelectedPlantId(null);
          setNotifications([]);
        }
      }

      fetchPosts();
      fetchLikes();
      fetchComments();
    };

    syncUser();
  }, []);

  const selectedPlant =
    plants.find((plant) => plant.id === selectedPlantId) || plants[0];

  const addDays = (dateStr: string, days: number) => {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + days);
    return toDateString(date);
  };

  const getNextWateringDate = (plant: Plant) => {
    return addDays(plant.last_watered, plant.watering_cycle);
  };

  const todayWateringPlants = plants.filter((plant) => {
    return getNextWateringDate(plant) <= todayStr;
  });

  const myPosts = posts.filter((post) => post.user_id === user?.id);

  const getLikeCount = (postId: string) => {
    return likes.filter((like) => like.post_id === postId).length;
  };

  const isLikedByMe = (postId: string) => {
    return likes.some(
      (like) => like.post_id === postId && like.user_id === user?.id
    );
  };

  const getPostComments = (postId: string) => {
    return comments.filter((comment) => comment.post_id === postId);
  };

  const getCommentCount = (postId: string) => {
    return getPostComments(postId).length;
  };

  const createNotification = async (
    receiverId: string,
    postId: string,
    type: "like" | "comment",
    message: string
  ) => {
    if (!user) return;
    if (receiverId === user.id) return;

    const { error } = await supabase.from("notifications").insert({
      receiver_id: receiverId,
      sender_id: user.id,
      post_id: postId,
      type,
      message,
    });

    if (error) {
      console.error(error);
    }
  };

  const handleNaverLogin = () => {
    setAuthMessage("");
    window.location.href = "/api/auth/naver/login";
  };

  const logout = async () => {
    await supabase.auth.signOut();
    await fetch("/api/auth/naver/logout", { method: "POST" });
    setUser(null);
    setPlants([]);
    setSelectedPlantId(null);
    setNotifications([]);
    setSelectedPost(null);
    setPage("home");
  };

  const goProtectedPage = (target: Page) => {
    if (!user) {
      setAuthMessage("로그인이 필요한 기능입니다.");
      setPage("login");
      return;
    }

    setPage(target);
  };

  const openPostDetail = (post: CommunityPost) => {
    setSelectedPost(post);
    setCommunityTab("detail");
  };

  const closePostDetail = () => {
    setSelectedPost(null);
    setCommunityTab("home");
  };

  const handleImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        image: reader.result as string,
      }));
    };

    reader.readAsDataURL(file);
  };

  const handlePostImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      setPostForm((prev) => ({
        ...prev,
        image: reader.result as string,
      }));
    };

    reader.readAsDataURL(file);
  };

  const addPlant = async () => {
    if (!user) {
      setAuthMessage("식물을 등록하려면 먼저 로그인해주세요.");
      setPage("login");
      return;
    }

    if (!form.name.trim()) {
      alert("식물 이름을 입력해주세요!");
      return;
    }

    if (editingPlantId) {
      const { error } = await supabase
        .from("plants")
        .update({
          name: form.name,
          species: form.species,
          watering_cycle: Number(form.watering_cycle),
          last_watered: form.last_watered,
          memo: form.memo,
          image: form.image,
        })
        .eq("id", editingPlantId)
        .eq("user_id", user.id);

      if (error) {
        alert(error.message);
        return;
      }

      setEditingPlantId(null);
    } else {
      const { error } = await supabase.from("plants").insert({
        user_id: user.id,
        name: form.name,
        species: form.species,
        watering_cycle: Number(form.watering_cycle),
        last_watered: form.last_watered,
        memo: form.memo,
        image: form.image,
      });

      if (error) {
        alert(error.message);
        return;
      }
    }

    setForm({
      name: "",
      species: "",
      watering_cycle: "7",
      last_watered: todayStr,
      memo: "",
      image: "",
    });

    await fetchPlants(user.id);
    setPage("plants");
  };

  const addPost = async () => {
    if (!user) {
      setAuthMessage("게시글을 작성하려면 먼저 로그인해주세요.");
      setPage("login");
      return;
    }

    if (!postForm.title.trim() || !postForm.content.trim()) {
      alert("제목과 내용을 입력해주세요!");
      return;
    }

    const { error } = await supabase.from("community_posts").insert({
      user_id: user.id,
      title: postForm.title,
      content: postForm.content,
      image: postForm.image,
    });

    if (error) {
      alert(error.message);
      return;
    }

    setPostForm({
      title: "",
      content: "",
      image: "",
    });

    await fetchPosts();
    setCommunityTab("mine");
  };

  const deletePost = async (id: string) => {
    if (!user) {
      setAuthMessage("게시글을 삭제하려면 먼저 로그인해주세요.");
      setPage("login");
      return;
    }

    if (!confirm("이 게시글을 삭제할까요?")) return;

    const { error } = await supabase
      .from("community_posts")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      alert(error.message);
      return;
    }

    if (selectedPost?.id === id) {
      setSelectedPost(null);
      setCommunityTab("mine");
    }

    await fetchPosts();
    await fetchLikes();
    await fetchComments();
  };

  const sharePost = async (postId: string) => {
    const url = `${window.location.origin}?post=${postId}`;

    try {
      await navigator.clipboard.writeText(url);
      alert("게시글 링크가 복사되었어요!");
    } catch {
      alert(url);
    }
  };

  const toggleLike = async (post: CommunityPost) => {
    if (!user) {
      setAuthMessage("좋아요를 누르려면 먼저 로그인해주세요.");
      setPage("login");
      return;
    }

    const alreadyLiked = isLikedByMe(post.id);

    if (alreadyLiked) {
      const { error } = await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", user.id);

      if (error) {
        alert(error.message);
        return;
      }
    } else {
      const { error } = await supabase.from("post_likes").insert({
        post_id: post.id,
        user_id: user.id,
      });

      if (error) {
        alert(error.message);
        return;
      }

      await createNotification(
        post.user_id,
        post.id,
        "like",
        "회원님의 게시글에 좋아요가 눌렸어요 ❤️"
      );
    }

    await fetchLikes();

    if (user) {
      await fetchNotifications(user.id);
    }
  };

  const addComment = async (post: CommunityPost) => {
    if (!user) {
      setAuthMessage("댓글을 작성하려면 먼저 로그인해주세요.");
      setPage("login");
      return;
    }

    const content = commentInputs[post.id]?.trim();

    if (!content) {
      alert("댓글 내용을 입력해주세요!");
      return;
    }

    const { error } = await supabase.from("post_comments").insert({
      post_id: post.id,
      user_id: user.id,
      content,
    });

    if (error) {
      alert(error.message);
      return;
    }

    setCommentInputs((prev) => ({
      ...prev,
      [post.id]: "",
    }));

    await createNotification(
      post.user_id,
      post.id,
      "comment",
      "회원님의 게시글에 댓글이 달렸어요 💬"
    );

    await fetchComments();

    if (user) {
      await fetchNotifications(user.id);
    }
  };

  const deleteComment = async (commentId: string) => {
    if (!user) {
      setAuthMessage("댓글을 삭제하려면 먼저 로그인해주세요.");
      setPage("login");
      return;
    }

    if (!confirm("이 댓글을 삭제할까요?")) return;

    const { error } = await supabase
      .from("post_comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", user.id);

    if (error) {
      alert(error.message);
      return;
    }

    await fetchComments();
  };

  const markNotificationsRead = async () => {
    if (!user) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("receiver_id", user.id);

    if (error) {
      alert(error.message);
      return;
    }

    await fetchNotifications(user.id);
  };

  const startEditPlant = (plant: Plant) => {
    setEditingPlantId(plant.id);

    setForm({
      name: plant.name,
      species: plant.species || "",
      watering_cycle: String(plant.watering_cycle),
      last_watered: plant.last_watered,
      memo: plant.memo || "",
      image: plant.image || "",
    });

    setPage("register");
  };

  const cancelEdit = () => {
    setEditingPlantId(null);
    setForm({
      name: "",
      species: "",
      watering_cycle: "7",
      last_watered: todayStr,
      memo: "",
      image: "",
    });
    setPage("plants");
  };

  const deletePlant = async (id: string) => {
    if (!confirm("이 식물을 삭제할까요?")) return;

    const { error } = await supabase.from("plants").delete().eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    if (user) {
      await fetchPlants(user.id);
    }
  };

  const resetData = async () => {
    if (!user) {
      alert("로그인이 필요합니다.");
      return;
    }

    if (!confirm("모든 식물 데이터를 삭제할까요?")) return;

    const { error } = await supabase
      .from("plants")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      alert(error.message);
      return;
    }

    setPlants([]);
    setSelectedPlantId(null);
  };

  const markWatered = async (dateStr: string) => {
    if (!selectedPlant || !user) return;

    const { error } = await supabase
      .from("plants")
      .update({ last_watered: dateStr })
      .eq("id", selectedPlant.id)
      .eq("user_id", user.id);

    if (error) {
      alert(error.message);
      return;
    }

    await fetchPlants(user.id);
  };

  const calendarCells = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();

    const cells: (Date | null)[] = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= lastDate; day++) {
      cells.push(new Date(year, month, day));
    }

    return cells;
  }, [calendarDate]);

  const getDayStatus = (dateStr: string) => {
    if (!selectedPlant) return "";

    const nextDate = getNextWateringDate(selectedPlant);

    if (dateStr === selectedPlant.last_watered) return "greenDay";
    if (dateStr === nextDate && dateStr < todayStr) return "redDay";
    if (dateStr === nextDate) return "yellowDay";

    return "";
  };

  const moveMonth = (amount: number) => {
    setCalendarDate(
      new Date(calendarDate.getFullYear(), calendarDate.getMonth() + amount, 1)
    );
  };

  const PlantCards = ({ showOnly = false }: { showOnly?: boolean }) => (
    <div className={showOnly ? "plantCards plantOnlyGrid" : "plantCards"}>
      {plants.length === 0 && <div className="emptyBox">{text.empty}</div>}

      {plants.map((plant) => (
        <article className="plantCard" key={plant.id}>
          <button className="deleteSmall" onClick={() => deletePlant(plant.id)}>
            🗑
          </button>

          <button
            className="plantImageBox"
            onClick={() => {
              setSelectedPlantId(plant.id);
              setPage("calendar");
            }}
          >
            {plant.image ? (
              <img src={plant.image} alt={plant.name} />
            ) : (
              <span>🪴</span>
            )}
          </button>

          <div className="plantBody">
            <h2>{plant.name}</h2>
            {plant.species && <p className="nickname">{plant.species} 🌿</p>}

            <div className="miniInfo">
              <div>
                <span>{text.wateringCycle}</span>
                <b>{plant.watering_cycle}일마다</b>
              </div>
              <div>
                <span>{text.lastWatered}</span>
                <b>{plant.last_watered}</b>
              </div>
            </div>

            <div className="memoLine">
              <span>메모</span>
              <p>{plant.memo || "메모가 없어요 🌿"}</p>
            </div>

            <div className="memoLine">
              <span>다음 물주기</span>
              <p>{getNextWateringDate(plant)}</p>
            </div>

            <button
              className="calendarButton"
              onClick={() => startEditPlant(plant)}
            >
              ✏️ 수정하기
            </button>

            <button
              className="calendarButton"
              onClick={() => {
                setSelectedPlantId(plant.id);
                setPage("calendar");
              }}
            >
              {text.viewCalendar}
            </button>
          </div>
        </article>
      ))}
    </div>
  );

  const PostCard = ({
    post,
    mine = false,
  }: {
    post: CommunityPost;
    mine?: boolean;
  }) => (
    <article className="communityCard">
      <button className="postOpenArea" onClick={() => openPostDetail(post)}>
        {post.image ? (
          <img src={post.image} alt={post.title} />
        ) : (
          <div>🪴</div>
        )}

        <h2>{post.title}</h2>
        <p>{post.content}</p>
      </button>

      <div className="postActions">
        {mine ? (
          <button disabled>❤️ {getLikeCount(post.id)}</button>
        ) : (
          <button onClick={() => toggleLike(post)}>
            {isLikedByMe(post.id) ? "❤️ 좋아요 취소" : "🤍 좋아요"}{" "}
            {getLikeCount(post.id)}
          </button>
        )}

        <button onClick={() => openPostDetail(post)}>
          💬 {getCommentCount(post.id)}
        </button>

        {mine && (
          <>
            <button
              onClick={() =>
                alert("게시글 수정 기능은 다음 단계에서 연결할게요!")
              }
            >
              ✏️ 수정
            </button>
            <button onClick={() => deletePost(post.id)}>🗑 삭제</button>
          </>
        )}

        <button onClick={() => sharePost(post.id)}>🔗 공유</button>
      </div>
    </article>
  );

  const PostDetail = ({ post }: { post: CommunityPost }) => (
    <>
      <button className="outlineBtn" onClick={closePostDetail}>
        ← 커뮤니티 홈으로
      </button>

      <div className="postDetailLayout">
        <section className="postDetailMain">
          {post.image ? (
            <img src={post.image} alt={post.title} />
          ) : (
            <div className="postDetailPlaceholder">🪴</div>
          )}

          <h1>{post.title}</h1>
          <p>{post.content}</p>

          <div className="postActions">
            <button onClick={() => toggleLike(post)}>
              {isLikedByMe(post.id) ? "❤️ 좋아요 취소" : "🤍 좋아요"}{" "}
              {getLikeCount(post.id)}
            </button>

            <button disabled>💬 {getCommentCount(post.id)}</button>

            {post.user_id === user?.id && (
              <button onClick={() => deletePost(post.id)}>🗑 삭제</button>
            )}

            <button onClick={() => sharePost(post.id)}>🔗 공유</button>
          </div>
        </section>

        <section className="postDetailComments">
          <h2>댓글</h2>

          {getPostComments(post.id).length === 0 && (
            <p className="commentEmpty">아직 댓글이 없어요.</p>
          )}

          {getPostComments(post.id).map((comment) => (
            <div className="commentItem" key={comment.id}>
              <p>{comment.content}</p>

              {comment.user_id === user?.id && (
                <button onClick={() => deleteComment(comment.id)}>삭제</button>
              )}
            </div>
          ))}

          <div className="commentInputRow">
            <textarea
              placeholder="댓글을 입력하세요"
              value={commentInputs[post.id] || ""}
              onChange={(e) =>
                setCommentInputs((prev) => ({
                  ...prev,
                  [post.id]: e.target.value,
                }))
              }
            ></textarea>

            <button onClick={() => addComment(post)}>등록</button>
          </div>
        </section>
      </div>
    </>
  );

  return (
    <main className={`app ${theme === "dark" ? "darkMode" : ""}`}>
      <header className="topbar">
        <button className="logo" onClick={() => setPage("home")}>
          🌿 PlantMate
        </button>

        <nav className="topNav">
          <button onClick={() => goProtectedPage("plants")}>
            🌱 {text.myPlants}
          </button>
          <button onClick={() => goProtectedPage("calendar")}>
            📅 {text.calendar}
          </button>
          <button onClick={() => goProtectedPage("community")}>
            👥 {text.community}
          </button>
          {user ? (
            <button onClick={logout}>🚪 로그아웃</button>
          ) : (
            <button onClick={() => setPage("login")}>🔐 로그인</button>
          )}
        </nav>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <button
            className={page === "plants" ? "sideActive" : ""}
            onClick={() => goProtectedPage("plants")}
          >
            🌿<span>{text.myPlants}</span>
          </button>
          <button
            className={page === "calendar" ? "sideActive" : ""}
            onClick={() => goProtectedPage("calendar")}
          >
            📅<span>{text.calendar}</span>
          </button>
          <button
            className={page === "community" ? "sideActive" : ""}
            onClick={() => goProtectedPage("community")}
          >
            💬<span>{text.community}</span>
          </button>
          <button
            className={page === "settings" ? "sideActive" : ""}
            onClick={() => setPage("settings")}
          >
            ⚙️<span>{text.settings}</span>
          </button>
        </aside>

        {page === "home" && (
          <section className="hero">
            <div>
              <p className="tag">반려식물 관리 캘린더</p>
              <h1>
                오늘도 내 식물을
                <br />
                건강하게 돌봐요
              </h1>
              <p className="desc">
                물주기 일정, 성장 기록, 사진 공유를 한 번에 관리할 수 있는
                반려식물 관리 웹서비스입니다.
              </p>
              <div className="buttonRow">
                <button
                  className="greenBtn"
                  onClick={() => goProtectedPage("register")}
                >
                  내 식물 등록하기
                </button>
                <button
                  className="outlineBtn"
                  onClick={() => goProtectedPage("calendar")}
                >
                  대시보드 보기
                </button>
              </div>
            </div>

            <div className="heroPreview">
              <div className="emojiPlant">💧</div>
              <h2>오늘 물줘야 하는 식물</h2>

              {user ? (
                todayWateringPlants.length > 0 ? (
                  <>
                    <p>총 {todayWateringPlants.length}개의 식물이 기다리고 있어요!</p>
                    <div className="wateringList">
                     {todayWateringPlants.slice(0, 3).map((plant) => (
                       <div className="wateringItem" key={plant.id}>
                         <span>🪴</span>
                          <div>
                           <strong>{plant.name}</strong>
                           <p>{plant.species || "반려식물"}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p>오늘은 물주기 일정이 없어요 🌿</p>
                )
              ) : (
                <p>로그인하면 오늘의 물주기 일정을 볼 수 있어요.</p>
              )}
            </div>
          </section>
        )}

        {page === "login" && (
          <section className="authPage">
            <div className="authCard">
              <p className="tag">Naver Account</p>
              <h1>네이버 로그인</h1>
              <p>
                네이버 계정으로 내 반려식물 기록과 커뮤니티 기능을 사용할 수
                있어요.
              </p>

              {authMessage && <div className="authMessage">{authMessage}</div>}

              <button className="naverBtn full" onClick={handleNaverLogin}>
                <span>N</span>
                네이버로 로그인
              </button>
            </div>
          </section>
        )}

        {page === "register" && (
          <section className="registerPage">
            <h1>{editingPlantId ? "식물 정보 수정하기" : "내 식물 등록하기"}</h1>
            <p>
              {editingPlantId
                ? "등록된 반려식물 정보를 수정해보세요 ✏️"
                : "소중한 반려식물 정보를 등록해보세요 🌱"}
            </p>

            <div className="formCard">
              <label>
                식물 이름
                <input
                  placeholder="예: 몬스테라"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>

              <label>
                종류
                <input
                  placeholder="예: 다육식물, 스투키, 산세베리아"
                  value={form.species}
                  onChange={(e) =>
                    setForm({ ...form, species: e.target.value })
                  }
                />
              </label>

              <label>
                물주기 주기
                <input
                  type="number"
                  value={form.watering_cycle}
                  onChange={(e) =>
                    setForm({ ...form, watering_cycle: e.target.value })
                  }
                />
              </label>

              <label>
                마지막 물 준 날짜
                <input
                  type="date"
                  value={form.last_watered}
                  onChange={(e) =>
                    setForm({ ...form, last_watered: e.target.value })
                  }
                />
              </label>

              <label>
                메모
                <textarea
                  placeholder="예: 햇빛을 좋아해요 🌞"
                  value={form.memo}
                  onChange={(e) => setForm({ ...form, memo: e.target.value })}
                />
              </label>

              <label>
                식물 사진
                <input type="file" accept="image/*" onChange={handleImage} />
              </label>

              {form.image && (
                <img className="preview" src={form.image} alt="preview" />
              )}

              <button className="greenBtn full" onClick={addPlant}>
                {editingPlantId ? "수정 완료" : "등록하기"}
              </button>

              {editingPlantId && (
                <button className="outlineBtn full" onClick={cancelEdit}>
                  수정 취소
                </button>
              )}
            </div>
          </section>
        )}

        {page === "plants" && (
          <section className="panel plantOnlyPanel">
            <div className="panelHeader">
              <div>
                <h1>{text.title}</h1>
                <p>내가 등록한 반려식물 목록이에요.</p>
              </div>
              <button className="greenBtn" onClick={() => setPage("register")}>
                {text.add}
              </button>
            </div>

            <PlantCards showOnly />
          </section>
        )}

        {page === "calendar" && (
          <section className="dashboard">
            <div className="panel plantPanel">
              <div className="panelHeader">
                <div>
                  <h1>{text.title}</h1>
                  <p>식물을 클릭하면 캘린더를 볼 수 있어요.</p>
                </div>
                <button className="greenBtn" onClick={() => setPage("register")}>
                  {text.add}
                </button>
              </div>

              <PlantCards />
            </div>

            <div className="panel calendarPanel">
              <div className="calendarHeader">
                <div>
                  <h1>{text.calendarTitle}</h1>
                  {selectedPlant && (
                    <select
                      value={selectedPlant.id}
                      onChange={(e) => setSelectedPlantId(e.target.value)}
                    >
                      {plants.map((plant) => (
                        <option key={plant.id} value={plant.id}>
                          {plant.name} {plant.species && `(${plant.species})`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="monthControl">
                  <button onClick={() => moveMonth(-1)}>‹</button>
                  <h2>
                    {calendarDate.getFullYear()}년 {calendarDate.getMonth() + 1}
                    월
                  </h2>
                  <button onClick={() => moveMonth(1)}>›</button>
                </div>
              </div>

              <div className="legend">
                <span>
                  <i className="yellowDot"></i>예정
                </span>
                <span>
                  <i className="greenDot"></i>마지막 물 준 날
                </span>
                <span>
                  <i className="redDot"></i>놓침
                </span>
                <span>
                  <i className="todayDot"></i>오늘
                </span>
              </div>

              {selectedPlant ? (
                <>
                  <div className="calendarBox">
                    <div className="weekGrid">
                      {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
                        <b key={d}>{d}</b>
                      ))}
                    </div>

                    <div className="dateGrid">
                      {calendarCells.map((date, index) => {
                        if (!date) return <div key={index} />;

                        const dateStr = toDateString(date);
                        const status = getDayStatus(dateStr);
                        const isToday = dateStr === todayStr;

                        return (
                          <button
                            key={dateStr}
                            className={`day ${status} ${
                              isToday ? "today" : ""
                            }`}
                            onClick={() => markWatered(dateStr)}
                          >
                            {date.getDate()}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="tip">
                    🌿 날짜를 클릭하면 그 날짜가 마지막 물 준 날로 저장돼요.
                  </div>
                </>
              ) : (
                <div className="emptyBox">식물을 등록하면 캘린더가 보여요.</div>
              )}
            </div>
          </section>
        )}

        {page === "community" && (
          <section className="communityPage">
            <div className="communityLayout">
              <aside className="communitySidebar">
                <h2>커뮤니티</h2>

                <button
                  className={communityTab === "home" ? "activeSetting" : ""}
                  onClick={() => setCommunityTab("home")}
                >
                  🏠 홈
                </button>

                <button
                  className={
                    communityTab === "notifications" ? "activeSetting" : ""
                  }
                  onClick={() => setCommunityTab("notifications")}
                >
                  🔔 알림
                </button>

                <button
                  className={communityTab === "mine" ? "activeSetting" : ""}
                  onClick={() => setCommunityTab("mine")}
                >
                  🌿 내 게시글
                </button>
              </aside>

              <div className="communityContent">
                {communityTab === "home" && (
                  <>
                    <h1>식물 커뮤니티</h1>
                    <p>다른 사람들의 반려식물 기록과 관리 팁을 둘러보세요.</p>

                    <div className="communityGrid">
                      {posts.length === 0 && (
                        <div className="emptyBox">
                          아직 커뮤니티 게시글이 없어요.
                        </div>
                      )}

                      {posts.map((post) => (
                        <PostCard post={post} key={post.id} />
                      ))}
                    </div>
                  </>
                )}

                {communityTab === "detail" && selectedPost && (
                  <PostDetail post={selectedPost} />
                )}

                {communityTab === "notifications" && (
                  <>
                    <div className="panelHeader">
                      <div>
                        <h1>알림</h1>
                        <p>내 게시글의 좋아요와 댓글 알림을 모아볼 수 있어요.</p>
                      </div>

                      <button className="greenBtn" onClick={markNotificationsRead}>
                        모두 읽음
                      </button>
                    </div>

                    <div className="plantCards">
                      {notifications.length === 0 && (
                        <div className="emptyBox">아직 알림이 없어요 🔔</div>
                      )}

                      {notifications.map((notification) => (
                        <div
                          className="emptyBox"
                          key={notification.id}
                          style={{
                            border: notification.is_read
                              ? "1px solid #e2ece0"
                              : "2px solid #3f7d46",
                          }}
                        >
                          <b>
                            {notification.type === "like" ? "❤️ 좋아요" : "💬 댓글"}
                          </b>
                          <p>{notification.message}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {communityTab === "mine" && (
                  <>
                    <div className="panelHeader">
                      <div>
                        <h1>내 게시글</h1>
                        <p>내가 업로드한 커뮤니티 게시글만 모아봤어요.</p>
                      </div>

                      <button
                        className="greenBtn"
                        onClick={() => setCommunityTab("upload")}
                      >
                        + 게시글 업로드
                      </button>
                    </div>

                    <div className="communityGrid">
                      {myPosts.length === 0 && (
                        <div className="emptyBox">
                          아직 내가 작성한 게시글이 없어요.
                        </div>
                      )}

                      {myPosts.map((post) => (
                        <PostCard post={post} mine key={post.id} />
                      ))}
                    </div>
                  </>
                )}

                {communityTab === "upload" && (
                  <>
                    <h1>게시글 업로드</h1>
                    <p>나의 반려식물 기록과 관리 팁을 공유해요.</p>

                    <div className="formCard">
                      <label>
                        게시글 제목
                        <input
                          placeholder="예: 우리집 몬스테라 근황"
                          value={postForm.title}
                          onChange={(e) =>
                            setPostForm({ ...postForm, title: e.target.value })
                          }
                        />
                      </label>

                      <label>
                        게시글 내용
                        <textarea
                          placeholder="식물 성장 기록이나 관리 팁을 적어보세요."
                          value={postForm.content}
                          onChange={(e) =>
                            setPostForm({
                              ...postForm,
                              content: e.target.value,
                            })
                          }
                        />
                      </label>

                      <label>
                        게시글 사진
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePostImage}
                        />
                      </label>

                      {postForm.image && (
                        <img
                          className="preview"
                          src={postForm.image}
                          alt="post preview"
                        />
                      )}

                      <button className="greenBtn full" onClick={addPost}>
                        업로드 완료
                      </button>

                      <button
                        className="outlineBtn full"
                        onClick={() => setCommunityTab("mine")}
                      >
                        취소
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {page === "settings" && (
          <section className="settingsPage">
            <h1>⚙️ 설정</h1>
            <p>PlantMate 사용 환경을 바꿀 수 있어요.</p>

            <div className="settingCard">
              <div>
                <h2>언어 설정</h2>
                <p>한국어 또는 영어로 메뉴를 바꿔요.</p>
              </div>
              <div className="settingButtons">
                <button
                  className={language === "ko" ? "activeSetting" : ""}
                  onClick={() => setLanguage("ko")}
                >
                  한국어
                </button>
                <button
                  className={language === "en" ? "activeSetting" : ""}
                  onClick={() => setLanguage("en")}
                >
                  English
                </button>
              </div>
            </div>

            <div className="settingCard">
              <div>
                <h2>화면 모드</h2>
                <p>밝은 모드와 야간모드를 선택할 수 있어요.</p>
              </div>
              <div className="settingButtons">
                <button
                  className={theme === "light" ? "activeSetting" : ""}
                  onClick={() => setTheme("light")}
                >
                  ☀️ 밝은 모드
                </button>
                <button
                  className={theme === "dark" ? "activeSetting" : ""}
                  onClick={() => setTheme("dark")}
                >
                  🌙 야간모드
                </button>
              </div>
            </div>

            <div className="settingCard dangerCard">
              <div>
                <h2>데이터 초기화</h2>
                <p>등록한 식물 데이터를 모두 삭제해요.</p>
              </div>
              <button className="dangerBtn" onClick={resetData}>
                전체 삭제
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
