const express = require('express');

const homeController = require('../controllers/homeController');
const backendHealthController = require('../controllers/backendHealthController');
const newsController = require('../controllers/newsController');
const authenticationController = require('../controllers/authenticationController');

const router = express.Router();
router.get('/', homeController.renderHome);
router.get('/articles', homeController.renderArticles);
router.post('/view-article', homeController.renderArticle);
router.get('/login', authenticationController.renderLogin);
router.post('/login', authenticationController.handleLogin);
router.post('/register', authenticationController.handleRegister);
router.post('/logout', authenticationController.logout);
router.get('/api/backend-health', backendHealthController.getBackendHealth);
router.get('/api/news', newsController.getTopHeadlines);
router.get('/api/news/popular', newsController.getPopularNews);
router.get('/api/news/most-viewed', newsController.getMostViewedNews);
router.get('/api/news/top-story', newsController.getTopNewsStory);
router.get('/api/news/category', newsController.getNewsByCategory);

module.exports = router;
