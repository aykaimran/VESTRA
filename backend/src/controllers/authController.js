import bcrypt from "bcryptjs";


export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({message: "Name, email and password are required"});
    }
//check here if user exists in database

    const hashedPassword = await bcrypt.hash(password, 10);
// save in database here

    res.status(201).json({message: "Signup successful",user: { name, email }});

  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    //find user here and compare passwords

    res.json({message: "Login successful",user: { email }});

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};