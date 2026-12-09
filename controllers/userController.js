const { supabase } = require("../db/db");

exports.createUser = async (req, res) => {
  let authUserId;
  try {
    const { email, name, password, status = true, role = "user" } = req.body;
    if (!email || !name || !password) {
      return res.status(400).json({ success: false, message: "Please provide all the required fields" });
    }
    if (!["admin", "user"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });
    if (authError) throw authError;
    authUserId = authData.user.id;

    const { data: user, error } = await supabase
      .from("users")
      .insert({ id: authUserId, email, name, status, role })
      .select("id, email, name, status, role, created_at")
      .single();
    if (error) throw error;
    const { id, ...profile } = user;
    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: { _id: id, ...profile },
    });
  } catch (err) {
    if (authUserId) await supabase.auth.admin.deleteUser(authUserId);
    return res.status(400).json({ success: false, message: err.message });
  }
};

exports.getAllUsers = async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from("users")
      .select("id, email, name, status, role, created_at")
      .eq("role", "user")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return res.status(200).json({
      success: true,
      data: data.map(({ id, ...user }) => ({ _id: id, ...user })),
      message: "Users fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.blockUsers = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ success: false, message: "Please provide userId" });
    const { data: user, error: findError } = await supabase
      .from("users")
      .select("id, status")
      .eq("id", userId)
      .maybeSingle();
    if (findError) throw findError;
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    const { error } = await supabase.from("users").update({ status: !user.status }).eq("id", userId);
    if (error) throw error;
    return res.status(200).json({ success: true, message: "User updated successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteUsers = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ success: false, message: "Please provide a user ID" });
    const { data: profile, error: findError } = await supabase
      .from("users")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    if (findError) throw findError;
    if (!profile) return res.status(404).json({ success: false, message: "User not found" });
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) throw error;
    return res.status(200).json({ success: true, message: "User is deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
