const { supabase } = require("../db/db");

exports.auth = async (req, res, next) => {
  try {
    const token = req.cookies.pulseworks_token ||
      req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) {
      return res.status(401).json({ success: false, message: "Unauthorized access" });
    }

    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("id, name, email, role, status")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!user || !user.status) {
      return res.status(401).json({ success: false, message: "No active user found" });
    }
    req.user = { ...user, _id: user.id };
    return next();
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.authAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "This route is only for admin users" });
  }
  return next();
};

exports.authUsers = (req, res, next) => {
  if (req.user.role !== "user") {
    return res.status(403).json({ success: false, message: "This route is only for users" });
  }
  return next();
};
