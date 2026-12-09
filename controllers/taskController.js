const { supabase } = require("../db/db");

const visibleTasks = (user) =>
  supabase
    .from("tasks")
    .select("*")
    .eq(user.role === "admin" ? "assigned_by" : "assigned_to", user.id);

const toApiTask = (task, assignedUser) => ({
  _id: task.id,
  title: task.title,
  description: task.description,
  priority: task.priority,
  status: task.status,
  assignedTo: assignedUser || task.assigned_to,
  assignedBy: task.assigned_by,
  createdAt: task.created_at,
});

const includeAssignees = async (tasks) => {
  if (!tasks.length) return [];
  const userIds = [...new Set(tasks.map((task) => task.assigned_to))];
  const { data: users, error } = await supabase
    .from("users")
    .select("id, name, email")
    .in("id", userIds);
  if (error) throw error;
  const usersById = new Map(users.map(({ id, ...user }) => [id, { _id: id, ...user }]));
  return tasks.map((task) => toApiTask(task, usersById.get(task.assigned_to)));
};

const sendError = (res, err) =>
  res.status(500).json({ success: false, message: err.message });

exports.createTask = async (req, res) => {
  try {
    const { taskName, taskDescription, priority = "low", assignTo } = req.body;
    if (!taskName || !taskDescription || !assignTo) {
      return res.status(400).json({ success: false, message: "Please provide all the required fields" });
    }
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("id, status")
      .eq("id", assignTo)
      .maybeSingle();
    if (userError) throw userError;
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (!user.status) return res.status(400).json({ success: false, message: "User is inactive" });

    const { data: task, error } = await supabase
      .from("tasks")
      .insert({
        title: taskName,
        description: taskDescription,
        priority,
        assigned_to: assignTo,
        assigned_by: req.user.id,
      })
      .select("*")
      .single();
    if (error) throw error;
    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: toApiTask(task),
    });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.getTask = async (req, res) => {
  try {
    const { data, error } = await visibleTasks(req.user).order("created_at", { ascending: false });
    if (error) throw error;
    const tasks = await includeAssignees(data);
    return res.status(200).json({ success: true, data: tasks, message: "Tasks fetched successfully" });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ success: false, message: "Please provide a task ID" });
    const { data, error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("assigned_by", req.user.id)
      .select("id");
    if (error) throw error;
    if (!data.length) return res.status(404).json({ success: false, message: "Task not found" });
    return res.status(200).json({ success: true, message: "Task deleted successfully" });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.getAllTaskStats = async (req, res) => {
  try {
    const ownerField = req.user.role === "admin" ? "assigned_by" : "assigned_to";
    const count = async (status) => {
      let query = supabase.from("tasks").select("id", { count: "exact", head: true })
        .eq(ownerField, req.user.id);
      if (status) query = query.eq("status", status);
      const { count: total, error } = await query;
      if (error) throw error;
      return total || 0;
    };
    const [totalTasks, totalPendingTasks, totalInProgressTasks, totalCompletedTasks] = await Promise.all([
      count(), count("pending"), count("in-progress"), count("completed"),
    ]);
    return res.status(200).json({
      success: true,
      data: { totalTasks, totalPendingTasks, totalInProgressTasks, totalCompletedTasks },
      message: "Task stats fetched successfully",
    });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.getRecentTasks = async (req, res) => {
  try {
    const { data, error } = await visibleTasks(req.user)
      .order("created_at", { ascending: false })
      .limit(5);
    if (error) throw error;
    const tasks = req.user.role === "admin" ? await includeAssignees(data) : data.map((row) => toApiTask(row));
    return res.status(200).json({ success: true, data: tasks, message: "Recent tasks fetched successfully" });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.filterTasksByStatus = async (req, res) => {
  try {
    const allowed = ["pending", "in-progress", "completed"];
    if (!allowed.includes(req.params.status)) {
      return res.status(400).json({ success: false, message: "Invalid task status" });
    }
    const { data, error } = await visibleTasks(req.user).eq("status", req.params.status);
    if (error) throw error;
    return res.status(200).json({
      success: true,
      data: await includeAssignees(data),
      message: "Tasks filtered successfully",
    });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.tasksByPriority = async (req, res) => {
  try {
    const { priority } = req.query;
    if (!["low", "medium", "high"].includes(priority)) {
      return res.status(400).json({ success: false, message: "Please provide a valid priority" });
    }
    const { data, error } = await visibleTasks(req.user).eq("priority", priority);
    if (error) throw error;
    return res.status(200).json({
      success: true,
      data: await includeAssignees(data),
      message: "Tasks filtered by priority successfully",
    });
  } catch (err) {
    return sendError(res, err);
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    if (!id || !["pending", "in-progress", "completed"].includes(status)) {
      return res.status(400).json({ success: false, message: "Please provide a valid task ID and status" });
    }
    const { data, error } = await supabase
      .from("tasks")
      .update({ status })
      .eq("id", id)
      .eq("assigned_to", req.user.id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      return res.status(404).json({ success: false, message: "Task not found or you are not authorized to update it" });
    }
    return res.status(200).json({
      success: true,
      message: "Task status updated successfully",
      data: toApiTask(data),
    });
  } catch (err) {
    return sendError(res, err);
  }
};
