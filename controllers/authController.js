const { supabase, createAuthClient } = require("../db/db");

exports.loginFunction = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Please provide all the details" });
    }

    const { data: authData, error: authError } = await createAuthClient().auth.signInWithPassword({
      email,
      password,
    });
    if (authError || !authData.user) {
      return res.status(401).json({ success: false, message: "Email or password is incorrect" });
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("id, name, email, role, status")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!user || !user.status) {
      return res.status(403).json({ success: false, message: "User is inactive or no profile was found" });
    }

    const token = authData.session.access_token;
    res.cookie("pulseworks_token", token, {
      httpOnly: true,
      maxAge: authData.session.expires_in * 1000,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.logoutFunction = async (_req, res) => {
  res.clearCookie("pulseworks_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  return res.status(200).json({ success: true, message: "User logged out successfully" });
};
