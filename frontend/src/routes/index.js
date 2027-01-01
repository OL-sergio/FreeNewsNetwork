const express = require('express');

const homeController = require('../controllers/homeController');
const backendHealthController = require('../controllers/backendHealthController');
const newsController = require('../controllers/newsController');
const authenticationController = require('../controllers/authenticationController');
const savedArticleController = require('../controllers/savedArticleController');
const pageController = require('../controllers/pageController');
const requireBackendAvailability = require('../middleware/backendAvailability');

const router = express.Router();
router.use(requireBackendAvailability);
router.get('/', homeController.renderHome);
router.get('/articles', homeController.renderArticles);
router.get('/favorites', savedArticleController.renderFavorites);
router.get('/about', pageController.renderAbout);
router.get('/contact', pageController.renderContact);
router.get('/profile', pageController.renderProfile);
router.get('/settings', pageController.renderSettings);
router.get('/error/400', pageController.renderBadRequest);
router.post('/view-article', homeController.renderArticle);
router.post('/api/articles/saved', savedArticleController.save);
router.get('/api/articles/saved', savedArticleController.getSavedStatus);
router.get('/api/articles/saved/list', savedArticleController.list);
router.delete('/api/articles/saved', savedArticleController.remove);
router.get('/login', authenticationController.renderLogin);
router.post('/login', authenticationController.handleLogin);
router.get('/api/auth/login-status', authenticationController.getLoginLockStatus);
router.post('/register', authenticationController.handleRegister);
router.post('/logout', authenticationController.logout);
router.get('/api/backend-health', backendHealthController.getBackendHealth);
router.get('/api/news', newsController.getTopHeadlines);
router.get('/api/news/popular', newsController.getPopularNews);
router.get('/api/news/most-viewed', newsController.getMostViewedNews);
router.get('/api/news/top-story', newsController.getTopNewsStory);
router.get('/api/news/category', newsController.getNewsByCategory);

module.exports = router;
