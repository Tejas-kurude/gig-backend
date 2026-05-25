import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { applyCoordinatesToJobData } from './indiaLocations.js';

const categories = [
  { name: 'Transport', icon: '🚗', slug: 'transport' },
  { name: 'Teaching', icon: '📚', slug: 'teaching' },
  { name: 'Home Services', icon: '🏠', slug: 'homeservices' },
  { name: 'Repair & Maintenance', icon: '🔧', slug: 'repair' },
  { name: 'Events & Helpers', icon: '🎉', slug: 'events' },
  { name: 'Fitness & Care', icon: '💪', slug: 'fitness' },
  { name: 'Technical & Freelance', icon: '💻', slug: 'technical' },
  { name: 'Others', icon: '📌', slug: 'others' },
];

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Job.deleteMany(),
    Application.deleteMany(),
    Conversation.deleteMany(),
    Message.deleteMany(),
  ]);

  console.log('Cleared existing data');

  const admin = await User.create({
    fullName: 'Admin User',
    email: 'admin@gigconnect.com',
    password: 'admin123',
    role: 'admin',
    avatar: '👑',
  });

  const jobGiver = await User.create({
    fullName: 'Tech Startup Inc',
    email: 'employer@gigconnect.com',
    password: 'password123',
    role: 'job-giver',
    avatar: '🏢',
    description: 'Digital innovation company',
    websiteUrl: 'www.techstartup.com',
    rating: 4.7,
    reviewsCount: 42,
    jobsPosted: 5,
    activeJobs: 3,
    totalSpent: 85000,
  });

  const jobSeeker = await User.create({
    fullName: 'John Doe',
    email: 'seeker@gigconnect.com',
    password: 'password123',
    role: 'job-seeker',
    avatar: '👤',
    title: 'Full Stack Developer',
    bio: 'Passionate about building amazing web applications',
    skills: ['React', 'Next.js', 'Node.js', 'MongoDB'],
    rating: 4.8,
    reviewsCount: 24,
    completedJobs: 18,
    earnings: 15000,
    profileViews: 342,
  });

  const sarah = await User.create({
    fullName: 'Sarah Johnson',
    email: 'sarah@example.com',
    password: 'password123',
    role: 'job-giver',
    avatar: '👩',
    rating: 4.8,
  });

  await Category.insertMany(categories);

  const jobsData = [
    {
      title: 'Home Cleaning Service Needed',
      category: 'Home Services',
      categorySlug: 'homeservices',
      description: 'Need someone to clean a 2-bedroom apartment thoroughly. Should take about 4 hours.',
      budget: 2500,
      duration: '1 day',
      city: 'Mumbai',
      area: 'Bandra West',
      location: 'Bandra West, Mumbai',
      latitude: 19.0596,
      longitude: 72.8295,
      urgency: 'High',
      postedBy: sarah._id,
    },
    {
      title: 'Piano Teacher for 8-Year-Old',
      category: 'Teaching',
      categorySlug: 'teaching',
      description: 'Looking for experienced piano teacher for my daughter. 2 sessions per week.',
      budget: 800,
      duration: 'ongoing',
      city: 'Bengaluru',
      area: 'Koramangala',
      location: 'Koramangala, Bengaluru',
      latitude: 12.9352,
      longitude: 77.6245,
      urgency: 'Medium',
      postedBy: jobGiver._id,
    },
    {
      title: 'Same-Day Delivery - Small Packages',
      category: 'Transport',
      categorySlug: 'transport',
      description: 'Need to deliver 3 small packages across the city today.',
      budget: 600,
      duration: '2 hours',
      location: 'Hitech City, Hyderabad',
      latitude: 17.4474,
      longitude: 78.3762,
      urgency: 'Urgent',
      postedBy: jobGiver._id,
    },
    {
      title: 'Website Redesign Project',
      category: 'Technical & Freelance',
      categorySlug: 'technical',
      description: 'Need to redesign company website with modern UI. Approximately 3 weeks of work.',
      budget: 45000,
      duration: '3 weeks',
      location: 'Gurugram, Haryana',
      latitude: 28.4595,
      longitude: 77.0266,
      urgency: 'Medium',
      status: 'In Progress',
      postedBy: jobGiver._id,
    },
    {
      title: 'Dog Walking Service',
      category: 'Fitness & Care',
      categorySlug: 'fitness',
      description: 'Need someone to walk our golden retriever 3 times a week.',
      budget: 500,
      duration: 'ongoing',
      location: 'Connaught Place, Delhi',
      latitude: 28.6315,
      longitude: 77.2167,
      urgency: 'Low',
      postedBy: sarah._id,
    },
    {
      title: 'Event Setup Helpers',
      category: 'Events & Helpers',
      categorySlug: 'events',
      description: 'Need 4 helpers for wedding decoration setup this Saturday.',
      budget: 3200,
      duration: 'Full day (8 hours)',
      location: 'Salt Lake, Kolkata',
      latitude: 22.5800,
      longitude: 88.4200,
      urgency: 'High',
      postedBy: jobGiver._id,
    },
    {
      title: 'AC Repair - Urgent',
      category: 'Repair & Maintenance',
      categorySlug: 'repair',
      description: 'Split AC not cooling. Need technician today.',
      budget: 1200,
      duration: '1-2 hours',
      location: 'Viman Nagar, Pune',
      latitude: 18.5679,
      longitude: 73.9143,
      urgency: 'Urgent',
      postedBy: sarah._id,
    },
  ];

  const jobs = await Job.insertMany(
    jobsData.map((job) => {
      const city =
        job.city ||
        (job.location?.includes(',') ? job.location.split(',').pop()?.trim() : job.location) ||
        '';
      return applyCoordinatesToJobData({ ...job, city });
    })
  );

  await Category.updateMany({}, { $set: { jobCount: 1 } });
  for (const cat of categories) {
    const count = jobs.filter((j) => j.categorySlug === cat.slug).length;
    await Category.updateOne({ slug: cat.slug }, { $set: { jobCount: count || Math.floor(Math.random() * 200) + 50 } });
  }

  const app1 = await Application.create({
    job: jobs[0]._id,
    applicant: jobSeeker._id,
    jobGiver: sarah._id,
    proposalText: 'I have 3 years of cleaning experience and can start today.',
    budget: 150,
    status: 'Pending',
  });

  const app2 = await Application.create({
    job: jobs[3]._id,
    applicant: jobSeeker._id,
    jobGiver: jobGiver._id,
    proposalText: 'Full-stack developer with React expertise. Portfolio available.',
    budget: 2500,
    status: 'Accepted',
  });

  await Application.create({
    job: jobs[2]._id,
    applicant: jobSeeker._id,
    jobGiver: jobGiver._id,
    proposalText: 'I have a vehicle and can deliver today.',
    budget: 45,
    status: 'Rejected',
  });

  jobs[0].applicantsCount = 1;
  jobs[3].applicantsCount = 1;
  jobs[2].applicantsCount = 1;
  await Promise.all(jobs.map((j) => j.save()));

  const conversation = await Conversation.create({
    participants: [jobSeeker._id, jobGiver._id],
    subject: 'Interested in your profile',
    lastMessage: 'Perfect! We are looking for a logo redesign.',
    lastMessageAt: new Date(),
  });

  await Message.insertMany([
    {
      conversation: conversation._id,
      sender: jobGiver._id,
      content: 'Hi! We saw your profile and think you are a great fit for our design project. Are you interested?',
      readBy: [jobGiver._id, jobSeeker._id],
    },
    {
      conversation: conversation._id,
      sender: jobSeeker._id,
      content: 'Yes, I am very interested! Can you tell me more about the project details?',
      readBy: [jobSeeker._id],
    },
    {
      conversation: conversation._id,
      sender: jobGiver._id,
      content: 'Perfect! We are looking for a logo redesign for our startup. Budget is ₹5000 and timeline is 1 week.',
      readBy: [jobGiver._id],
    },
  ]);

  console.log('\n✅ Database seeded successfully!\n');
  console.log('Test accounts:');
  console.log('  Admin:      admin@gigconnect.com / admin123');
  console.log('  Job Giver:  employer@gigconnect.com / password123');
  console.log('  Job Seeker: seeker@gigconnect.com / password123');
  console.log(`\n  Created ${jobs.length} jobs, ${3} applications, 1 conversation\n`);

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
